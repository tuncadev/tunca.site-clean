const $ = selector => document.querySelector(selector);
let state;
let busy = false;

function feedback(text, error = false) {
  $('#feedback').textContent = text;
  $('#feedback').classList.toggle('error', error);
}

async function request(url, method = 'GET', data) {
  const response = await fetch(url, { method, credentials: 'same-origin', cache: 'no-store',
    headers: data ? { 'Content-Type': 'application/json' } : {}, body: data ? JSON.stringify(data) : undefined });
  if (response.status === 401) throw new Error('Sign in again by reopening the dashboard.');
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || 'The request failed.');
  return result;
}

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function button(text, action) {
  const node = element('button', text, 'secondary'); node.type = 'button';
  node.addEventListener('click', () => perform(action)); return node;
}

function list(selector, items, render, empty) {
  const container = $(selector); container.replaceChildren();
  if (!items.length) container.append(element('p', empty));
  else items.forEach(item => container.append(render(item)));
}

const date = value => value ? new Date(value).toLocaleString() : 'Not checked yet';

async function load() {
  state = await request('/api/dashboard/state');
  window.dispatchEvent(new CustomEvent('dashboard:state', { detail: state }));
  $('#callback').textContent = state.upwork.callback;
  $('#connection-status').textContent = state.upwork.connected ? 'Connected' : 'Setup in progress';
  $('#upwork-status').textContent = state.upwork.connected ? 'Your account is connected.' : state.upwork.configured
    ? 'Your credentials are configured. Authorize your account to continue.' : 'Waiting for your approved API key and secret.';
  $('#email-status').textContent = state.email.configured ? 'Alerts will be sent to ' + state.email.recipient + '.'
    : 'Recipient: ' + state.email.recipient + '. Add the SMTP password to enable delivery.';
  $('#connect').disabled = !state.upwork.configured;
  $('#connect').textContent = state.upwork.connected ? 'Reconnect Upwork' : 'Connect Upwork';
  $('#disconnect').hidden = !state.upwork.connected;
  $('#check').disabled = !state.upwork.connected || state.running;
  list('#searches', state.searches, search => {
    const row = element('article');
    row.append(element('h3', search.label), element('p', search.expression), element('small',
      (search.enabled ? 'Enabled' : 'Paused') + ' · Every ' + search.interval_minutes + ' min · ' + date(search.last_run)));
    if (search.last_error) row.append(element('p', search.last_error));
    const actions = element('div', undefined, 'actions');
    actions.append(button(search.enabled ? 'Pause' : 'Enable', async () => {
      await request('/api/dashboard/searches', 'PUT', { id: search.id, enabled: !search.enabled });
    }), button('Delete', async () => {
      if (window.confirm('Delete the saved search “' + search.label + '”?')) await request('/api/dashboard/searches', 'DELETE', { id: search.id });
    }));
    row.append(actions); return row;
  }, 'No saved searches yet.');
  $('#unread').textContent = '(' + state.notifications.filter(item => !item.read_at).length + ' unread)';
  list('#notifications', state.notifications, item => {
    const row = element('article', undefined, item.read_at ? '' : 'unread');
    row.append(element('h3', item.title), element('p', item.message), element('small', date(item.created_at) +
      (item.email_status !== 'none' ? ' · Email: ' + item.email_status : '')));
    if (item.url) { const link = element('a', 'View on Upwork'); link.href = item.url; link.rel = 'noreferrer'; row.append(link); }
    return row;
  }, 'No notifications yet. New matches will appear here.');
  list('#jobs', state.jobs, item => {
    const row = element('article'); const title = element(item.url ? 'a' : 'h3', item.title);
    if (item.url) { title.href = item.url; title.rel = 'noreferrer'; }
    row.append(title, element('p', item.description.slice(0, 350)), element('small', item.search_label + ' · Found ' + date(item.found_at))); return row;
  }, 'Connect Upwork and enable a search to see matching jobs.');
  if ($('#case-select').options.length === 1) state.cases.forEach(item => {
    const option = element('option', item.title); option.value = item.slug; $('#case-select').append(option);
  });
}

async function perform(action, message = 'Saved.') {
  if (busy) return;
  busy = true;
  try { await action(); await load(); feedback(message); }
  catch (error) { feedback(error.message || 'The request failed.', true); }
  finally { busy = false; }
}

$('#refresh').addEventListener('click', () => perform(async () => {}, 'Dashboard refreshed.'));
$('#connect').addEventListener('click', () => perform(async () => {
  const result = await request('/api/upwork/connect', 'POST', {});
  window.location.assign(result.url);
}, 'Opening Upwork…'));
$('#disconnect').addEventListener('click', () => perform(async () => {
  if (window.confirm('Remove local Upwork tokens and pause searches?')) await request('/api/upwork/disconnect', 'POST', {});
}));
$('#check').addEventListener('click', () => perform(() => request('/api/dashboard/check', 'POST', {}), 'Due searches checked. See each search for its result.'));
$('#read').addEventListener('click', () => perform(() => request('/api/dashboard/notifications/read', 'POST', {})));
$('#search-form').addEventListener('submit', event => {
  event.preventDefault(); const form = event.currentTarget;
  perform(async () => { await request('/api/dashboard/searches', 'POST', Object.fromEntries(new FormData(form))); form.reset(); }, 'Search saved and paused.');
});
$('#case-select').addEventListener('change', event => {
  const item = state?.cases.find(item => item.slug === event.target.value);
  $('#draft').value = item?.draft || '';
  $('#case-link').hidden = !item;
  if (item) $('#case-link').href = '/simple/work/' + encodeURIComponent(item.slug) + '/';
});
$('#draft-form').addEventListener('submit', event => {
  event.preventDefault(); const data = Object.fromEntries(new FormData(event.currentTarget));
  perform(() => request('/api/dashboard/drafts', 'PUT', data), 'Draft saved. Nothing has been published to Upwork.');
});
$('#copy').addEventListener('click', () => perform(() => navigator.clipboard.writeText($('#draft').value), 'Draft copied.'));
load().catch(error => feedback(error.message, true));
setInterval(() => { if (!busy && !document.hidden) load().catch(() => feedback('Could not refresh. Try Refresh dashboard.', true)); }, 60000);
