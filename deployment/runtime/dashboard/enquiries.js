(() => {
  const byId = id => document.getElementById(id);
  const { labels, display, type, groups, present } = window.EnquiryFields;
  let page = 1, pages = 1, sequence = 0, status = 'all', selected = null, items = [], busy = false;
  const node = (tag, text, className) => { const item = document.createElement(tag); if (text !== undefined) item.textContent = text; if (className) item.className = className; return item; };
  const date = timestamp => new Date(timestamp).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
  const badge = value => node('span', value[0].toUpperCase() + value.slice(1), 'enquiry-badge enquiry-badge--' + value);
  async function api(method = 'GET', data) {
    const params = new URLSearchParams({ status, page: String(page) });
    const response = await fetch('/api/dashboard/enquiries' + (method === 'GET' ? '?' + params : ''), {
      method, credentials: 'same-origin', cache: 'no-store', headers: data ? { 'Content-Type': 'application/json' } : {},
      body: data ? JSON.stringify(data) : undefined });
    const result = await response.json();
    if (!response.ok) throw new Error(response.status === 401 ? 'Sign in again to view enquiries.' : result.error || 'Could not load enquiries.');
    return result;
  }
  function empty(title, description) {
    const block = node('div', undefined, 'enquiry-empty');
    const symbol = node('span', '✉', 'enquiry-empty-symbol'); symbol.setAttribute('aria-hidden', 'true');
    block.append(symbol, node('h3', title), node('p', description)); return block;
  }
  function renderList() {
    const list = byId('enquiry-list'); list.replaceChildren();
    for (const item of items) {
      const row = node('button', undefined, 'enquiry-row'); row.type = 'button';
      row.setAttribute('aria-pressed', String(item.id === selected)); row.setAttribute('aria-controls', 'enquiry-detail');
      const top = node('span', undefined, 'enquiry-row-top');
      top.append(node('span', item.content.name, 'enquiry-sender'), node('time', date(item.created_at)));
      top.lastChild.dateTime = new Date(item.created_at).toISOString();
      const bottom = node('span', undefined, 'enquiry-row-bottom'); bottom.append(node('span', type(item.content)), badge(item.status));
      row.append(top, node('strong', item.content.title || 'A new conversation'), node('span', item.content.message, 'enquiry-preview'), bottom);
      row.addEventListener('click', () => {
        if (busy) return;
        selected = item.id;
        for (const button of list.children) button.setAttribute('aria-pressed', String(button === row));
        renderDetail();
        byId('enquiry-detail-title')?.focus({ preventScroll: true });
      });
      list.append(row);
    }
    if (!items.length) list.append(empty('All clear', status === 'all' ? 'New messages will appear here.' : 'No ' + status + ' enquiries right now.'));
  }
  async function update(item, nextStatus) {
    if (busy) return;
    busy = true; sequence++; byId('enquiry-feedback').textContent = 'Saving status…';
    byId('enquiry-detail').querySelectorAll('button').forEach(button => button.disabled = true);
    try { await api('PUT', { id: item.id, status: nextStatus }); }
    catch (error) { byId('enquiry-feedback').textContent = error.message; busy = false; renderDetail(); return; }
    busy = false; await load();
  }
  function renderDetail() {
    const panel = byId('enquiry-detail'); panel.replaceChildren();
    const item = items.find(entry => entry.id === selected);
    if (!item) { panel.append(empty('Room for the next opportunity', 'Choose an enquiry to read its details and continue the conversation.')); return; }
    const header = node('header', undefined, 'enquiry-detail-header');
    const kicker = node('div', undefined, 'enquiry-detail-kicker'); kicker.append(node('span', type(item.content), 'enquiry-eyebrow'), badge(item.status));
    const heading = node('h3', item.content.title || 'Message from ' + item.content.name); heading.id = 'enquiry-detail-title'; heading.tabIndex = -1;
    header.append(kicker, heading, node('p', 'Received ' + new Date(item.created_at).toLocaleString()));
    panel.append(header);
    const sender = node('div', undefined, 'enquiry-contact');
    const avatar = node('span', item.content.name.split(/\s+/).slice(0, 2).map(word => Array.from(word)[0]).join('').toUpperCase(), 'enquiry-avatar'); avatar.setAttribute('aria-hidden', 'true');
    const identity = node('div'); identity.append(node('strong', item.content.name), node('span', item.content.email));
    const reply = node('a', 'Reply by email ↗', 'enquiry-reply');
    reply.href = 'mailto:' + encodeURIComponent(item.content.email) + '?subject=' + encodeURIComponent('Re: ' + (item.content.title || 'Your enquiry'));
    sender.append(avatar, identity, reply); panel.append(sender);
    for (const [title, keys] of groups) {
      const fields = keys.filter(key => present(item.content[key]) && !['name', 'email', 'title'].includes(key));
      if (!fields.length) continue;
      const section = node('section', undefined, 'enquiry-section'); section.append(node('h4', title));
      const content = node('dl', undefined, 'enquiry-details');
      for (const key of fields) {
        const pair = node('div', undefined, ['message', 'scope', 'currentState', 'materials', 'hiringProcess', 'deadlineNote'].includes(key) ? 'enquiry-field-wide' : '');
        pair.append(node('dt', labels[key]), node('dd', display(key, item.content[key]))); content.append(pair);
      }
      section.append(content); panel.append(section);
    }
    const actions = node('div', undefined, 'enquiry-detail-actions');
    for (const [nextStatus, label] of [['read', 'Mark as read'], ['new', 'Mark as new'], ['archived', 'Archive enquiry']]) {
      if (item.status === nextStatus) continue;
      const button = node('button', label, 'secondary'); button.type = 'button';
      button.addEventListener('click', () => update(item, nextStatus)); actions.append(button);
    }
    panel.append(actions);
  }
  async function load() {
    if (busy) return;
    const current = ++sequence;
    byId('enquiry-feedback').textContent = 'Loading enquiries…';
    byId('enquiry-workspace').setAttribute('aria-busy', 'true');
    try {
      const result = await api(); if (current !== sequence) return;
      pages = result.pages;
      if (page > pages) { page = pages; return load(); }
      items = result.items;
      if (!items.some(item => item.id === selected)) selected = items[0]?.id || null;
      document.querySelectorAll('[data-count]').forEach(element => element.textContent = result.counts[element.dataset.count] || 0);
      renderList(); renderDetail();
      byId('enquiry-feedback').textContent = result.total + (result.total === 1 ? ' enquiry' : ' enquiries');
      byId('enquiry-page').textContent = page + ' / ' + pages;
      byId('enquiry-prev').disabled = page <= 1; byId('enquiry-next').disabled = page >= pages;
    } catch (error) { if (current === sequence) byId('enquiry-feedback').textContent = error.message; }
    finally { if (current === sequence) byId('enquiry-workspace').setAttribute('aria-busy', 'false'); }
  }
  byId('enquiry-filters').addEventListener('click', event => {
    const button = event.target.closest('button[data-status]'); if (!button || busy) return;
    status = button.dataset.status; page = 1;
    byId('enquiry-filters').querySelectorAll('button').forEach(item => item.setAttribute('aria-pressed', String(item === button)));
    load();
  });
  byId('enquiry-prev').addEventListener('click', () => { if (page > 1 && !busy) { page--; load(); } });
  byId('enquiry-next').addEventListener('click', () => { if (page < pages && !busy) { page++; load(); } });
  byId('enquiry-refresh').addEventListener('click', load);
  // Do not erase the reading position on the dashboard's regular state refresh.
  window.addEventListener('dashboard:state', event => {
    const configured = event.detail?.email?.configured;
    const note = byId('enquiry-email-note');
    if (note) note.textContent = configured ? 'New enquiry details are queued for dev@tunca.site.' : 'Email is waiting for SMTP configuration. Enquiries remain saved here.';
  });
  renderDetail(); load();
})();
