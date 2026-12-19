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
  form.onsubmit = async event => {
    event.preventDefault();
    const button = form.querySelector('[type=submit]');
    if (button.disabled) return;
    for (const id of ['name','email','area',...(child ? ['guardian-name'] : [])]) el(id).value = el(id).value.trim();
    if (!form.reportValidity() || el('name').value.length < 2 || el('area').value.length < 2) {
      status('Please check your name, email, area and role.', 'error'); return;
    }
    button.disabled = childButton.disabled = true;
    try {
      const { error } = await client.from('purandara_nadige_registrations').insert({
        participant_name: el('name').value, contact_email: el('email').value,
        area_of_residence: el('area').value, participation: el('role').value,
        participant_type: child ? 'child' : 'adult',
        guardian_name: child ? el('guardian-name').value : null, guardian_consent: child && el('consent').checked
      });
      if (error && (child || error.code !== '23505')) throw error;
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
    showForm(false);
    const { data: previous } = await client.from('purandara_nadige_registrations')
      .select('id').eq('owner_user_id', user.id).eq('participant_type','adult').limit(1);
    alreadyRegistered = Boolean(previous?.length);
    if (alreadyRegistered && !child) success();
  } catch { status('Registration could not load. Please refresh and try again.', 'error'); }
})();
