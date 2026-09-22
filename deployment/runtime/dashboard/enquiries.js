(() => {
  const byId = id => document.getElementById(id);
  const labels = { name: 'Name', email: 'Email', company: 'Company', website: 'Website', title: 'Project / role',
    message: 'Message / brief', projectType: 'Project type', employmentType: 'Employment type', stack: 'Preferred technologies',
    otherStack: 'Other technologies', currentState: 'Existing work', scope: 'Features and integrations', materials: 'Available resources',
    workMode: 'Working arrangement', location: 'Location / time zone', hiringProcess: 'Hiring process', currency: 'Currency',
    budget: 'Project budget', compensation: 'Compensation and period', timing: 'Timing', deadline: 'Target date', deadlineNote: 'Timing context',
    theme: 'Portfolio theme', locale: 'Language' };
  const values = { wordpress: 'WordPress', woocommerce: 'WooCommerce', shopify: 'Shopify', 'react-next': 'React / Next.js',
    node: 'Node.js', 'php-laravel': 'PHP / Laravel', python: 'Python', other: 'Other', unsure: 'Not sure / would like advice',
    unknown: 'Does not know about technologies', 'under-1000': 'Under 1,000', '1000-3000': '1,000–3,000', '3000-10000': '3,000–10,000',
    '10000-25000': '10,000–25,000', '25000-plus': '25,000+', flexible: 'Flexible', asap: 'As soon as possible',
    '1-3-months': 'Within 1–3 months', '3-6-months': 'Within 3–6 months', specific: 'Specific date',
    'full-time': 'Full-time', 'part-time': 'Part-time', contract: 'Contract', remote: 'Remote', hybrid: 'Hybrid', onsite: 'On site',
    website: 'Website', ecommerce: 'Online store', application: 'Web / business application', automation: 'AI or automation',
    maintenance: 'Maintenance / improvements', consultation: 'Consultation' };
  let page = 1, pages = 1, sequence = 0;
  const node = (tag, text, className) => { const item = document.createElement(tag); if (text !== undefined) item.textContent = text; if (className) item.className = className; return item; };
  const type = item => item.content.form === 'contact' ? 'Contact' : item.content.kind === 'employment' ? 'Employment offer' : 'Project brief';
  const choices = new Set(['projectType', 'employmentType', 'workMode', 'budget', 'timing']);
  const display = (key, value) => key === 'stack' ? value.map(entry => Object.hasOwn(values, entry) ? values[entry] : entry).join(', ')
    : choices.has(key) && Object.hasOwn(values, value) ? values[value] : value;
  async function api(method = 'GET', data) {
    const params = new URLSearchParams({ status: byId('enquiry-status').value, page: String(page) });
    const response = await fetch('/api/dashboard/enquiries' + (method === 'GET' ? '?' + params : ''), {
      method, credentials: 'same-origin', cache: 'no-store', headers: data ? { 'Content-Type': 'application/json' } : {},
      body: data ? JSON.stringify(data) : undefined });
    const result = await response.json();
    if (!response.ok) throw new Error(response.status === 401 ? 'Sign in again to view enquiries.' : result.error || 'Could not load enquiries.');
    return result;
  }
  function render(item) {
    const row = node('details', undefined, 'enquiry-item');
    const summary = node('summary');
    summary.append(node('strong', item.content.title || item.content.name), node('span', type(item) + ' · ' + item.status),
      node('small', item.content.name + ' · ' + new Date(item.created_at).toLocaleString()));
    row.append(summary);
    const content = node('dl', undefined, 'enquiry-details');
    for (const [key, label] of Object.entries(labels)) {
      const value = item.content[key];
      if (!value || (Array.isArray(value) && !value.length)) continue;
      const pair = node('div'); pair.append(node('dt', label), node('dd', display(key, value))); content.append(pair);
    }
    row.append(content);
    const actions = node('div', undefined, 'actions');
    const reply = node('a', 'Reply by email');
    reply.href = 'mailto:' + encodeURIComponent(item.content.email) + '?subject=' + encodeURIComponent('Re: ' + (item.content.title || 'Your enquiry'));
    const label = node('label', 'Status'); const select = node('select');
    for (const status of ['new', 'read', 'archived']) { const option = node('option', status[0].toUpperCase() + status.slice(1)); option.value = status; select.append(option); }
    select.value = item.status; label.append(select);
    select.addEventListener('change', async () => {
      select.disabled = true;
      try { await api('PUT', { id: item.id, status: select.value }); await load(); }
      catch (error) { byId('enquiry-feedback').textContent = error.message; select.value = item.status; }
      finally { select.disabled = false; }
    });
    actions.append(reply, label); row.append(actions); return row;
  }
  async function load() {
    const current = ++sequence;
    byId('enquiry-feedback').textContent = 'Loading enquiries…';
    try {
      const result = await api(); if (current !== sequence) return;
      pages = result.pages;
      if (page > pages) { page = pages; return load(); }
      const list = byId('enquiry-list'); list.replaceChildren();
      result.items.forEach(item => list.append(render(item)));
      if (!result.items.length) list.append(node('p', 'No enquiries in this view yet.'));
      byId('enquiry-feedback').textContent = result.total + ' enquiries · Page ' + page + ' of ' + pages;
      byId('enquiry-prev').disabled = page <= 1; byId('enquiry-next').disabled = page >= pages;
    } catch (error) { if (current === sequence) byId('enquiry-feedback').textContent = error.message; }
  }
  byId('enquiry-status').addEventListener('change', () => { page = 1; load(); });
  byId('enquiry-prev').addEventListener('click', () => { if (page > 1) { page--; load(); } });
  byId('enquiry-next').addEventListener('click', () => { if (page < pages) { page++; load(); } });
  byId('enquiry-refresh').addEventListener('click', load);
  window.addEventListener('dashboard:state', load);
  load();
})();
