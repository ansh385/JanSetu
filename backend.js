'use strict';

(() => {
  const config = window.JANSETU_SUPABASE;
  if (!config || !config.url || !config.publishableKey) return;
  const API = config.url.replace(/\/$/, '');
  const KEY = config.publishableKey;
  const SESSION_KEY = 'jansetu.auth.session.v1';
  const $ = (selector, root = document) => root.querySelector(selector);
  let session = readSession();
  let profile = null;
  let busy = false;

  function readSession() {
    try {
      const value = JSON.parse(sessionStorage.getItem(SESSION_KEY) || 'null');
      return value && value.access_token && value.refresh_token ? value : null;
    } catch { return null; }
  }
  function saveSession(value) {
    session = value;
    if (value) sessionStorage.setItem(SESSION_KEY, JSON.stringify(value));
    else sessionStorage.removeItem(SESSION_KEY);
  }
  async function request(path, options = {}, authenticated = false) {
    const headers = new Headers(options.headers || {});
    headers.set('apikey', KEY);
    headers.set('Authorization', authenticated && session?.access_token ? 'Bearer ' + session.access_token : 'Bearer ' + KEY);
    if (options.body && !(options.body instanceof Blob) && !(options.body instanceof FormData)) headers.set('Content-Type', 'application/json');
    const response = await fetch(API + path, { ...options, headers, cache: 'no-store' });
    const raw = await response.text();
    let data = null;
    try { data = raw ? JSON.parse(raw) : null; } catch { data = raw; }
    if (!response.ok) {
      const message = data && (data.msg || data.message || data.error_description || data.error) || 'Request failed (' + response.status + ')';
      throw new Error(String(message).slice(0, 240));
    }
    return data;
  }
  async function refreshSession() {
    if (!session?.refresh_token) return false;
    try {
      const next = await request('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: JSON.stringify({ refresh_token: session.refresh_token }) });
      saveSession(next); return true;
    } catch { saveSession(null); return false; }
  }
  async function authRequest(mode, email, password, name) {
    if (mode === 'signup') {
      const redirectTo = new URL('./', window.location.href).href;
      return request('/auth/v1/signup?redirect_to=' + encodeURIComponent(redirectTo), { method: 'POST', body: JSON.stringify({ email, password, data: { display_name: name } }) });
    }
    const result = await request('/auth/v1/token?grant_type=password', { method: 'POST', body: JSON.stringify({ email, password }) });
    if (result.access_token) saveSession(result);
    return result;
  }
  async function loadProfile() {
    if (!session?.access_token) { profile = null; return; }
    try {
      const rows = await request('/rest/v1/profiles?select=id,display_name,preferred_language,role&id=eq.' + encodeURIComponent(session.user.id) + '&limit=1', {}, true);
      profile = Array.isArray(rows) ? rows[0] || null : null;
    } catch { profile = null; }
  }
  function addAuthPanel() {
    const form = $('#reportForm');
    if (!form || $('#accountPanel')) return;
    const panel = document.createElement('section');
    panel.id = 'accountPanel';
    panel.className = 'account-panel';
    panel.setAttribute('aria-labelledby', 'accountTitle');
    panel.innerHTML = '<div class="account-heading"><div><span class="account-kicker">JANSETU ACCOUNT</span><h3 id="accountTitle">Sign in to submit a report</h3></div><span id="accountState" class="account-state">SIGN IN REQUIRED</span></div>' +
      '<p id="accountHelp" class="account-help">Create an account to submit reports that can be shared with the community. Use an email you can verify.</p>' +
      '<div id="authForm" class="auth-form"><label for="authName" id="authNameLabel" hidden>Name</label><input id="authName" name="name" maxlength="80" autocomplete="name" placeholder="Your name" hidden>' +
      '<label for="authEmail">Email address</label><input id="authEmail" name="email" type="email" maxlength="254" autocomplete="email" placeholder="you@example.com">' +
      '<label for="authPassword">Password</label><input id="authPassword" name="password" type="password" minlength="10" maxlength="128" autocomplete="current-password" placeholder="At least 10 characters">' +
      '<div class="auth-actions"><button class="button button-dark" id="authSubmit" type="button">Sign in</button><button class="auth-switch" id="authSwitch" type="button">Create account</button></div>' +
      '<button class="auth-logout" id="authLogout" type="button" hidden>Sign out</button><p id="authMessage" class="auth-message" role="status" aria-live="polite"></p></div>';
    form.prepend(panel);
    const authForm = $('#authForm', panel);
    let mode = 'signin';
    $('#authSwitch', panel).addEventListener('click', () => {
      mode = mode === 'signin' ? 'signup' : 'signin';
      const signup = mode === 'signup';
      $('#accountTitle', panel).textContent = signup ? 'Create your JanSetu account' : 'Sign in to submit a report';
      $('#authName', panel).hidden = !signup;
      $('#authNameLabel', panel).hidden = !signup;
      $('#authPassword', panel).autocomplete = signup ? 'new-password' : 'current-password';
      $('#authSubmit', panel).textContent = signup ? 'Create account' : 'Sign in';
      $('#authSwitch', panel).textContent = signup ? 'I already have an account' : 'Create account';
      $('#authMessage', panel).textContent = '';
    });
    $('#authSubmit', panel).addEventListener('click', async () => {
      const message = $('#authMessage', panel);
      const email = $('#authEmail', panel).value.trim().toLowerCase();
      const password = $('#authPassword', panel).value;
      const name = $('#authName', panel).value.trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 10) { message.textContent = 'Enter a valid email and a password of at least 10 characters.'; return; }
      if (mode === 'signup' && (name.length < 1 || name.length > 80)) { message.textContent = 'Enter your name (1–80 characters).'; return; }
      setBusy(true);
      try {
        const result = await authRequest(mode, email, password, name);
        if (mode === 'signup' && !result.access_token) message.textContent = 'Account created. Check your email to confirm it, then sign in here.';
        else { await loadProfile(); message.textContent = 'Signed in. Your reports will be linked to this account.'; updateAuthUI(); renderModeratorPanel(); }
      } catch (error) { message.textContent = error.message; }
      finally { setBusy(false); }
    });
    $('#authLogout', panel).addEventListener('click', async () => {
      try { if (session?.access_token) await request('/auth/v1/logout', { method: 'POST' }, true); } catch { /* clear local session regardless */ }
      saveSession(null); profile = null; updateAuthUI(); renderModeratorPanel();
    });
  }
  function setBusy(value) {
    busy = value;
    const button = $('#authSubmit');
    if (button) button.disabled = value;
    const submit = $('#reportForm button[type="submit"]');
    if (submit) submit.disabled = value;
  }
  function updateAuthUI() {
    const signedIn = !!session?.access_token;
    const state = $('#accountState');
    if (!state) return;
    state.textContent = signedIn ? 'SIGNED IN' : 'SIGN IN REQUIRED';
    state.classList.toggle('is-signed-in', signedIn);
    $('#accountTitle').textContent = signedIn ? 'Your JanSetu account' : 'Sign in to submit a report';
    $('#accountHelp').textContent = signedIn ? 'Signed in as ' + (session.user?.email || 'your account') + '. Reports are stored in the shared database.' : 'Create an account to submit reports that can be shared with the community. Use an email you can verify.';
    $('#authForm').querySelectorAll('label,input,.auth-actions').forEach(el => { el.hidden = signedIn; });
    $('#authLogout').hidden = !signedIn;
    if (signedIn) $('#authMessage').textContent = '';
    const disclaimer = $('.form-disclaimer');
    if (disclaimer) disclaimer.textContent = 'Community report only. This is not an official government complaint.';
    const privacy = $('[data-i18n="privacyNote"]');
    if (privacy) privacy.textContent = signedIn ? 'Reports are stored in JanSetu. Avoid including personal, financial or sensitive information.' : 'Sign in to submit a shared community report. Your report is not sent to a government office.';
  }
  async function uploadPhoto(file) {
    if (!file) return null;
    const allowed = new Map([['image/jpeg', 'jpg'], ['image/png', 'png'], ['image/webp', 'webp']]);
    if (!allowed.has(file.type) || file.size > 5 * 1024 * 1024) throw new Error('Choose a JPG, PNG or WebP image under 5 MB.');
    const path = session.user.id + '/' + crypto.randomUUID() + '.' + allowed.get(file.type);
    await request('/storage/v1/object/report-photos/' + path.split('/').map(encodeURIComponent).join('/'), { method: 'POST', headers: { 'Content-Type': file.type, 'x-upsert': 'false' }, body: file }, true);
    return path;
  }
  async function submitReport(event) {
    if (event.target !== event.currentTarget) return;
    event.preventDefault(); event.stopImmediatePropagation();
    const message = $('#formMessage');
    if (!session?.access_token) {
      message.textContent = 'Sign in or create an account above before submitting a shared report.';
      $('#accountPanel').scrollIntoView({ behavior: 'smooth', block: 'center' }); $('#authEmail').focus(); return;
    }
    const form = $('#reportForm');
    if (!form.reportValidity() || busy) return;
    const data = new FormData(form);
    const title = String(data.get('title') || '').trim();
    const description = String(data.get('description') || '').trim();
    const locality = String(data.get('area') || '').trim();
    if (title.length < 4 || title.length > 100 || description.length < 10 || description.length > 1200 || locality.length < 2) {
      message.textContent = 'Add a title (4–100 characters), area (2–120 characters), and description (10–1,200 characters).'; return;
    }
    setBusy(true);
    let uploadedPath = null;
    try {
      const photo = $('#issuePhoto').files?.[0] || null;
      if (photo) uploadedPath = await uploadPhoto(photo);
      let latitude = null, longitude = null;
      if (typeof savedLocation === 'string' && savedLocation.includes(',')) {
        const coords = savedLocation.split(',').map(Number);
        if (coords.length === 2 && coords.every(Number.isFinite)) [latitude, longitude] = coords;
      }
      const result = await request('/rest/v1/rpc/submit_report', {
        method: 'POST',
        body: JSON.stringify({ p_title: title, p_category: data.get('category'), p_locality: locality, p_description: description, p_photo_path: uploadedPath, p_latitude: latitude, p_longitude: longitude })
      }, true);
      const row = Array.isArray(result) ? result[0] : result;
      if (!row?.reference_code) throw new Error('No report reference was returned. Please check your reports before retrying.');
      message.textContent = 'Shared report submitted. Reference: ' + row.reference_code + '. Moderation: ' + row.moderation_status + '.';
      $('#trackInput').value = row.reference_code;
      form.reset();
      if (typeof savedLocation !== 'undefined') savedLocation = '';
      $('#photoPreview')?.replaceChildren(); $('#photoPreview').hidden = true;
      $('#photoName').textContent = 'JPG, PNG · secure upload';
      await loadPublicReports();
    } catch (error) {
      if (uploadedPath) {
        try { await request('/storage/v1/object/report-photos/' + uploadedPath.split('/').map(encodeURIComponent).join('/'), { method: 'DELETE' }, true); } catch { /* orphan cleanup can be retried */ }
      }
      message.textContent = error.message;
    } finally { setBusy(false); }
  }
  function categoryLabel(value) {
    return ({ roads: 'Road', streetlight: 'Streetlight', water: 'Water', waste: 'Waste', drainage: 'Drainage', public_safety: 'Other', other: 'Other' })[value] || value;
  }
  async function loadPublicReports() {
    try {
      const rows = await request('/rest/v1/reports?select=reference_code,title,category,locality,status,moderation_status,created_at,latitude,longitude&moderation_status=eq.approved&order=created_at.desc&limit=100');
      const list = $('#issueList');
      if (!list || !Array.isArray(rows)) return;
      window.dispatchEvent(new CustomEvent('jansetu:reports', { detail: rows }));
      list.querySelectorAll('.remote-issue').forEach(node => node.remove());
      rows.forEach(item => {
        const row = document.createElement('article'); row.className = 'issue-item remote-issue'; row.dataset.category = categoryLabel(item.category);
        const symbol = document.createElement('span'); symbol.className = 'issue-symbol'; symbol.textContent = '•';
        const body = document.createElement('div');
        const title = document.createElement('h4'); title.textContent = item.title || 'Community report';
        const meta = document.createElement('p'); meta.textContent = categoryLabel(item.category) + ' · ' + item.locality + ' · ' + item.reference_code;
        body.append(title, meta);
        const status = document.createElement('span'); status.className = 'issue-status'; status.textContent = 'Community';
        row.append(symbol, body, status); list.prepend(row);
      });
      const sample = $('.sample-label');
      if (sample) sample.textContent = 'LIVE COMMUNITY REPORTS';
      $('#issueCount').textContent = String(rows.length).padStart(2,'0') + ' ITEMS';
    } catch (error) {
      const help = $('.sample-label'); if (help) help.title = 'Live reports unavailable: ' + error.message;
    }
  }
  async function trackReport() {
    const input = $('#trackInput'), result = $('#trackResult');
    const code = input.value.trim().toUpperCase();
    if (!code) { result.textContent = 'Enter the report reference first.'; return; }
    if (!session?.access_token) { result.textContent = 'Sign in with the account that submitted this report to view tracking details.'; return; }
    result.textContent = 'Looking up your shared report…';
    try {
      const rows = await request('/rest/v1/reports?select=reference_code,title,category,locality,status,moderation_status,moderation_reason,created_at&reference_code=eq.' + encodeURIComponent(code) + '&limit=1', {}, true);
      const report = Array.isArray(rows) ? rows[0] : null;
      if (!report) { result.textContent = 'No report found for this account. Check the reference or sign in with the submitting account.'; return; }
      result.replaceChildren();
      const title = document.createElement('strong'); title.textContent = report.reference_code + ' · ' + report.title;
      const details = document.createElement('p'); details.textContent = categoryLabel(report.category) + ' · ' + report.locality + ' · ' + new Date(report.created_at).toLocaleString();
      const status = document.createElement('p'); status.textContent = 'Community status: ' + report.status + ' · Moderation: ' + report.moderation_status;
      result.append(title, details, status);
    } catch (error) { result.textContent = error.message; }
  }

  async function loadModeratorQueue(panel) {
    const list = $('#moderatorQueue', panel);
    if (!list || !profile || !['admin','moderator'].includes(profile.role)) return;
    list.textContent = 'Loading moderation queue…';
    try {
      const rows = await request('/rest/v1/rpc/moderator_queue', { method: 'POST', body: '{}' }, true);
      list.replaceChildren();
      if (!Array.isArray(rows) || !rows.length) { list.textContent = 'No reports waiting for review.'; return; }
      rows.forEach(item => {
        const card = document.createElement('article');
        card.className = 'moderator-item';
        const heading = document.createElement('strong');
        heading.textContent = item.reference_code + ' · ' + item.title;
        const details = document.createElement('p');
        details.textContent = categoryLabel(item.category) + ' · ' + item.locality + ' · ' + item.moderation_status;
        const description = document.createElement('p');
        description.textContent = item.description;
        const actions = document.createElement('div');
        actions.className = 'moderator-actions';
        [['approved','Approve'],['rejected','Reject'],['flagged','Keep flagged']].forEach(([decision,label]) => {
          const button = document.createElement('button');
          button.type = 'button';
          button.textContent = label;
          button.addEventListener('click', async () => {
            button.disabled = true;
            try {
              await request('/rest/v1/rpc/moderate_report', {
                method: 'POST',
                body: JSON.stringify({ p_reference_code: item.reference_code, p_decision: decision, p_reason: decision === 'approved' ? null : 'Reviewed by JanSetu moderator.' })
              }, true);
              await loadModeratorQueue(panel);
              await loadPublicReports();
            } catch (error) {
              button.disabled = false;
              const note = document.createElement('p');
              note.textContent = error.message;
              card.append(note);
            }
          });
          actions.append(button);
        });
        card.append(heading, details, description, actions);
        list.append(card);
      });
    } catch (error) { list.textContent = 'Moderation queue unavailable: ' + error.message; }
  }

  function renderModeratorPanel() {
    if (!profile || !['admin','moderator'].includes(profile.role)) { $('#moderatorPanel')?.remove(); return; }
    if ($('#moderatorPanel')) return;
    const panel = document.createElement('section');
    panel.id = 'moderatorPanel';
    panel.className = 'moderator-panel';
    panel.innerHTML = '<div class="account-heading"><div><span class="account-kicker">STAFF ONLY</span><h3>Report moderation</h3></div><span class="account-state is-signed-in">MODERATOR</span></div><div id="moderatorQueue" class="moderator-queue" aria-live="polite"></div>';
    $('#accountPanel')?.after(panel);
    loadModeratorQueue(panel);
  }

  async function restoreEmailConfirmation() {
    const params = new URLSearchParams(window.location.hash.slice(1));
    const accessToken = params.get('access_token');
    const refreshToken = params.get('refresh_token');
    if (!accessToken || !refreshToken) return;
    const expiresIn = Number(params.get('expires_in') || 3600);
    const callbackSession = { access_token: accessToken, refresh_token: refreshToken, token_type: 'bearer', expires_at: Math.floor(Date.now() / 1000) + (Number.isFinite(expiresIn) ? expiresIn : 3600) };
    saveSession(callbackSession);
    try {
      const user = await request('/auth/v1/user', {}, true);
      saveSession({ ...callbackSession, user });
      window.history.replaceState(null, document.title, window.location.pathname + window.location.search);
    } catch {
      saveSession(null);
      const message = params.get('error_description') || 'Email confirmation could not finish. Please sign in again.';
      window.history.replaceState(null, document.title, window.location.pathname + window.location.search);
      window.addEventListener('DOMContentLoaded', () => { const node = $('#authMessage'); if (node) node.textContent = message; }, { once: true });
    }
  }

  function bind() {
    addAuthPanel();
    $('#reportForm')?.addEventListener('submit', submitReport, true);
    $('#trackButton')?.addEventListener('click', event => { event.preventDefault(); event.stopImmediatePropagation(); trackReport(); }, true);
    $('#trackInput')?.addEventListener('keydown', event => { if (event.key === 'Enter') { event.preventDefault(); trackReport(); } });
    $('#issuePhoto')?.addEventListener('change', () => { const label = $('#photoName'); if (label && $('#issuePhoto').files?.[0]) label.textContent = 'Selected for secure upload after submit'; });
    updateAuthUI(); renderModeratorPanel(); loadPublicReports();
  }
  document.addEventListener('DOMContentLoaded', async () => {
    await restoreEmailConfirmation();
    if (session && Date.now() / 1000 > (session.expires_at || 0) - 60) await refreshSession();
    if (session) await loadProfile();
    bind();
  });
})();