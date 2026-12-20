(async function () {
  const el = id => document.getElementById(id);
  const google = el('google'), form = el('details'), childButton = el('child');
  let client, user, child = false, alreadyRegistered = false;
  function status(message, kind = '') {
    el('status').textContent = message;
    el('status').className = 'form-message ' + kind;
  }
  function success() {
    form.hidden = true;
    childButton.hidden = false;
    childButton.textContent = 'Register a child under 18';
    status('Registration successful.', 'success');
  }
  function showForm(forChild) {
    el('phone-label').textContent = forChild ? 'Parent or guardian’s mobile number' : 'Mobile number';
    child = forChild;
    form.reset();
    el('name').value = child ? '' : user.user_metadata?.full_name || user.user_metadata?.name || '';
    el('email').value = user.email || '';
    el('guardian').hidden = !child;
    el('guardian-name').required = el('consent').required = child;
    if (child) el('guardian-name').value = user.user_metadata?.full_name || '';
    form.hidden = childButton.hidden = false;
    childButton.textContent = child ? 'Back to my registration' : 'Register a child under 18';
    status(child ? 'Enter your child’s name and your contact email.' : '');
  }
  childButton.onclick = () => {
    if (!form.hidden && child && alreadyRegistered) success();
    else showForm(form.hidden || !child);
  };
  google.onclick = async () => {
    google.disabled = true;
    try {
      sessionStorage.setItem('nade-google-pending', '1');
      const { error } = await client.auth.signInWithOAuth({ provider: 'google',
        options: { redirectTo: location.origin + '/purandara-nade-2027/register/' } });
      if (error) throw error;
    } catch {
      google.disabled = false;
      status('Google sign-in could not open. Please try again.', 'error');
    }
  };
  function readPhone(input) {
    const compact = input.value.trim().replace(/[ ()-]/g, '');
    const phone = /^\d{10}$/.test(compact) ? '+91' + compact : compact;
    if (/^\+[1-9]\d{6,14}$/.test(phone)) return phone;
    status('Enter a 10-digit Indian mobile number or include your international country code.', 'error');
    input.focus();
    return null;
  }
  async function showAccount() {
    const { data, error } = await client.from('purandara_nadige_registrations')
      .select('participant_type,phone').eq('owner_user_id', user.id);
    if (error) throw error;
    alreadyRegistered = data.some(row => row.participant_type === 'adult');
    const missing = data.some(row => !row.phone);
    el('complete-phone').hidden = !missing;
    if (missing) {
      form.hidden = childButton.hidden = true;
      status('You are already registered. Please add your contact number for the event.');
    } else if (alreadyRegistered) success();
    else showForm(false);
  }
  el('complete-phone').onsubmit = async event => {
    event.preventDefault();
    const phone = readPhone(el('existing-phone'));
    if (!phone) return;
    const button = event.currentTarget.querySelector('button');
    button.disabled = true;
    try {
      const { error } = await client.from('purandara_nadige_registrations')
        .update({phone}).eq('owner_user_id', user.id).is('phone', null);
      if (error) throw error;
      await showAccount();
      if (el('complete-phone').hidden) status('Your mobile number has been saved.', 'success');
    } catch { status('Could not confirm your number. Please try again.', 'error'); }
    finally { button.disabled = false; }
  };
  form.onsubmit = async event => {
    event.preventDefault();
    const button = form.querySelector('[type=submit]');
    if (button.disabled) return;
    for (const id of ['name','email','area',...(child ? ['guardian-name'] : [])]) el(id).value = el(id).value.trim();
    if (!form.reportValidity() || el('name').value.length < 2 || el('area').value.length < 2) {
      status('Please check your name, email, area and role.', 'error'); return;
    }
    const phone = readPhone(el('phone'));
    if (!phone) return;
    button.disabled = childButton.disabled = true;
    try {
      const { error } = await client.from('purandara_nadige_registrations').insert({
        phone, participant_name: el('name').value, contact_email: el('email').value,
        area_of_residence: el('area').value, participation: el('role').value,
        participant_type: child ? 'child' : 'adult',
        guardian_name: child ? el('guardian-name').value : null, guardian_consent: child && el('consent').checked
      });
      if (error) {
        if (child || error.code !== '23505') throw error;
        await showAccount();
        return;
      }
      if (!child) alreadyRegistered = true;
      success();
    } catch { status('Your registration could not be confirmed. Please try again.', 'error'); }
    finally { button.disabled = childButton.disabled = false; }
  };
  try {
    const cfg = await (await fetch('/api/purandara-config', { cache: 'no-store' })).json();
    client = window.supabase.createClient(cfg.url, cfg.anonKey);
    const callbackError = new URLSearchParams(location.hash.slice(1)).has('error') || new URLSearchParams(location.search).has('error');
    const { data, error } = await client.auth.getSession();
    if (error) throw error;
    history.replaceState(null, '', location.pathname);
    sessionStorage.removeItem('nade-google-pending');
    user = data.session?.user;
    if (!user) {
      google.hidden = false;
      status(callbackError ? 'Sign-in was interrupted. Please try again.' : '');
      return;
    }
    await showAccount();
  } catch { status('Registration could not load. Please refresh and try again.', 'error'); }
})();
