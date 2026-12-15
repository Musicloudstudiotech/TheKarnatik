(function () {
  const mapNode = document.getElementById('route-map');
  if (window.L && window.purandaraRoute && mapNode) {
    mapNode.textContent = '';
    const map = L.map(mapNode, { scrollWheelZoom: false });
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'
    }).addTo(map);
    const line = L.polyline(window.purandaraRoute.path, { color: '#9b3c25', weight: 5, opacity: 0.9, dashArray: '10 8' }).addTo(map);
    const indices = [0, 1, 2, 3, 4, 5, 6];
    indices.forEach((index) => {
      const point = window.purandaraRoute.points[index];
      const icon = L.divIcon({ className: 'map-pin', html: String(index + 1), iconSize: [29, 29], iconAnchor: [14, 14] });
      L.marker([point.lat, point.lng], { icon, title: point.label }).addTo(map).bindPopup(point.label);
    });
    map.fitBounds(line.getBounds(), { padding: [32, 32] });
    document.getElementById('map-tilt').hidden = false;
    document.getElementById('map-tilt').addEventListener('click', (event) => {
      const tilted = document.querySelector('.map-scene').classList.toggle('is-tilted');
      event.currentTarget.setAttribute('aria-pressed', String(tilted));
      event.currentTarget.textContent = tilted ? 'Return to flat map' : 'Tilt map for a 3D view';
    });
  }

  const status = document.getElementById('reg-status');
  const app = document.getElementById('reg-app');
  const signin = document.getElementById('signin-form');
  const signedIn = document.getElementById('signed-in');
  const form = document.getElementById('registration-form');
  const type = document.getElementById('participant-type');
  const guardian = document.getElementById('guardian-fields');
  const guardianName = document.getElementById('guardian-name');
  const consent = document.getElementById('guardian-consent');
  const list = document.getElementById('registration-list');
  let client;
  function message(text, kind) { status.textContent = text; status.className = 'form-message ' + (kind || ''); }
  function syncType() {
    const child = type.value === 'child';
    guardian.hidden = !child; guardianName.required = child; consent.required = child;
    if (!child) { guardianName.value = ''; consent.checked = false; }
  }
  async function loadRegistrations() {
    const { data, error } = await client.from('purandara_nadige_registrations').select('id,participant_name,participant_type,created_at').order('created_at', { ascending: false });
    if (error) { message('Registration storage is not ready. Please contact the team for now.', 'error'); return false; }
    list.replaceChildren();
    if (!data.length) { const li = document.createElement('li'); li.textContent = 'No registrations on this account yet.'; list.append(li); }
    for (const entry of data) { const li = document.createElement('li'); li.textContent = entry.participant_name + (entry.participant_type === 'child' ? ' — child under 18' : ' — adult'); list.append(li); }
    return true;
  }
  async function renderSession(session) {
    signin.hidden = !!session; signedIn.hidden = !session;
    if (session) {
      document.getElementById('account-email').textContent = session.user.email;
      if (await loadRegistrations()) message('');
    } else { message(''); }
  }
  async function start() {
    try {
      if (!window.supabase || !window.supabase.createClient) throw new Error('client unavailable');
      const response = await fetch('/api/purandara-config', { cache: 'no-store' });
      if (!response.ok) throw new Error('configuration unavailable');
      const cfg = await response.json();
      if (!cfg.url || !cfg.anonKey) throw new Error('configuration incomplete');
      fetch(cfg.url + '/auth/v1/settings', { headers: { apikey: cfg.anonKey } })
        .then(response => response.ok ? response.json() : null)
        .then(settings => {
          if (settings?.external?.facebook === true) {
            signin.elements.namedItem('facebook-login').disabled = false;
            document.getElementById('fb-label').textContent = 'Continue with Facebook';
          }
        })
        .catch(() => {});
      const returning = new URLSearchParams(location.hash.slice(1)).has('access_token') || new URLSearchParams(location.hash.slice(1)).has('error') || new URLSearchParams(location.search).has('code');
      client = window.supabase.createClient(cfg.url, cfg.anonKey, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
      const { data, error } = await client.auth.getSession();
      if (error) throw error;
      app.hidden = false; await renderSession(data.session);
      if (returning) {
        history.replaceState(null, '', location.pathname + '#register');
        document.getElementById('register').scrollIntoView();
        if (!data.session) message('Sign-in was interrupted. Please sign in again.', 'error');
      }
      client.auth.onAuthStateChange((event, session) => { if (event !== 'INITIAL_SESSION') setTimeout(() => renderSession(session), 0); });
    } catch (_) { message('Online registration is being set up. Please call the team for event details.', 'error'); }
  }
  signin.addEventListener('submit', async (event) => {
    event.preventDefault(); const button = event.submitter || signin.querySelector('button'); button.disabled = true;
    try {
      const { error } = await client.auth.signInWithOAuth({
        provider: button.value,
        options: { scopes: button.value === 'facebook' ? 'email' : undefined, redirectTo: window.location.origin + '/purandara-nadige-2027/' }
      });
      if (error) throw error;
    } catch (_) { message('Could not open sign-in. Please try again.', 'error'); }
    finally { button.disabled = false; }
  });
  type.addEventListener('change', syncType);
  document.getElementById('signout').addEventListener('click', async () => { await client.auth.signOut(); });
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    const button = form.querySelector('button[type=submit]'); button.disabled = true;
    try {
      const child = type.value === 'child';
      const updates = document.getElementById('update-preference').value;
      const area = document.getElementById('area-of-residence');
      if (area.value.trim().length < 2) { message('Please enter your locality or neighbourhood.', 'error'); area.focus(); return; }
      const address = document.getElementById('full-address');
      if (address.value.trim().length < 10) {
        message('Please enter your full postal address, including the postal code.', 'error');
        address.focus();
        return;
      }
      const record = { full_address: address.value.trim(), area_of_residence: area.value.trim(), participant_name: document.getElementById('participant-name').value.trim(), participant_type: type.value, guardian_name: child ? guardianName.value.trim() : null, guardian_consent: child && consent.checked, phone: document.getElementById('phone').value.trim(), participation: document.getElementById('participation').value, email_updates: ['email', 'both'].includes(updates), whatsapp_updates: ['whatsapp', 'both'].includes(updates) };
      if (record.whatsapp_updates) {
        const international = record.phone.replace(/[ ()-]/g, '');
        if (!/^\+[1-9]\d{6,14}$/.test(international)) {
          message('For WhatsApp, include your country code, for example +91 followed by your number.', 'error');
          document.getElementById('phone').focus();
          return;
        }
        record.phone = international;
      }
      if (record.participant_name.length < 2 || (child && (!record.guardian_name || !record.guardian_consent))) throw new Error('invalid');
      const { error } = await client.from('purandara_nadige_registrations').insert(record);
      if (error) throw error;
      form.reset(); syncType(); await loadRegistrations(); message('Registration saved. You can add another child if needed.', 'success');
    } catch (error) {
      message(error && error.code === '23505'
        ? 'This email has already been used for an adult registration. You can still add a child.'
        : 'Registration could not be saved. Please try again or contact the team.', 'error');
    }
    finally { button.disabled = false; }
  });
  syncType(); start();
})();
