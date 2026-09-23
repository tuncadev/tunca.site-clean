(() => {
  const base = '/admin/upwork/proposals';
  if (location.pathname !== base && !location.pathname.startsWith(base + '/')) return;
  const api = '/api/dashboard/proposals';
  const $ = selector => document.querySelector(selector);
  const form = $('#proposal-form');
  let id = location.pathname.replace(/\/$/, '').slice(base.length + 1);
  let dirty = false;
  let saving = false;
  let pageSequence = 0;
  const currency = value => value === '' ? '—' : new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(Number(value));

  function node(tag, text, className) {
    const item = document.createElement(tag);
    if (text !== undefined) item.textContent = text;
    if (className) item.className = className;
    return item;
  }

  function feedback(message, error = false) {
    $('#proposal-feedback').textContent = message;
    $('#proposal-feedback').classList.toggle('error', error);
  }

  async function request(url, method = 'GET', data) {
    const response = await fetch(url, { method, credentials: 'same-origin', cache: 'no-store',
      headers: data ? { 'Content-Type': 'application/json' } : {}, body: data ? JSON.stringify(data) : undefined });
    if (response.status === 401) throw new Error('Sign in again by reopening the proposal page.');
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'Could not save the proposal. Try again.');
    return result;
  }

  function addPage(value = '', focus = false) {
    const row = node('div', undefined, 'proposal-page-row');
    const label = node('label', 'Page URL');
    const input = document.createElement('input');
    input.type = 'url'; input.value = value; input.name = 'page';
    input.id = 'proposal-page-' + (++pageSequence);
    input.placeholder = location.origin + '/upwork/proposal/' + (id && id !== 'new' ? id : '<id>') + '/page-name';
    input.setAttribute('aria-describedby', 'proposal-page-hint');
    label.htmlFor = input.id; label.append(input);
    const open = node('a', 'Open ↗'); open.target = '_blank'; open.rel = 'noopener noreferrer';
    const updateLink = () => {
      let url;
      try { url = new URL(input.value.trim()); } catch {}
      const valid = url && ['http:', 'https:'].includes(url.protocol) && !url.username && !url.password;
      input.setCustomValidity(input.value.trim() && !valid ? 'Enter a full HTTP or HTTPS URL without embedded credentials.' : '');
      open.hidden = !valid;
      if (valid) open.href = url.href;
      else open.removeAttribute('href');
    };
    input.addEventListener('input', updateLink); updateLink();
    const remove = node('button', 'Remove', 'secondary'); remove.type = 'button';
    remove.setAttribute('aria-label', 'Remove page URL');
    remove.addEventListener('click', () => { row.remove(); dirty = true; $('#proposal-add-page').focus(); });
    row.append(label, open, remove); $('#proposal-pages').append(row);
    if (focus) input.focus();
  }

  function showSaved(proposal) {
    $('#proposal-form-title').textContent = proposal.title;
    $('#proposal-id').textContent = 'ID: ' + proposal.id;
    $('#proposal-save').textContent = 'Save changes';
    $('#proposal-saved-at').textContent = 'Saved ' + new Date(proposal.updatedAt).toLocaleString();
    $('#proposal-page-hint').textContent = 'Add full URLs, for example ' + location.origin + '/upwork/proposal/' + proposal.id + '/your-page-name. Saving a link does not create or publish a page.';
  }

  async function load() {
    if (!id) {
      const proposals = await request(api);
      $('#proposal-count').textContent = proposals.length + (proposals.length === 1 ? ' proposal' : ' proposals');
      const container = $('#proposal-list'); container.replaceChildren();
      if (!proposals.length) {
        const empty = node('div', undefined, 'panel empty-state');
        empty.append(node('h2', 'Your next opportunity starts here'), node('p', 'Create a proposal to keep its budget and design links together.'));
        container.append(empty);
      }
      proposals.forEach(proposal => {
        const card = node('article', undefined, 'panel proposal-card');
        const heading = node('div', undefined, 'proposal-card-heading');
        const title = node('h2'); const link = node('a', proposal.title); link.href = base + '/' + proposal.id; title.append(link);
        heading.append(title, node('span', proposal.accepted ? 'Accepted' : 'Not accepted', proposal.accepted ? 'badge is-connected' : 'badge'));
        card.append(heading, node('p', 'Offered ' + currency(proposal.offeredBudget) + ' · Approved ' + currency(proposal.approvedBudget) + ' · ' + proposal.pages.length + ' pages'),
          node('p', 'Updated ' + new Date(proposal.updatedAt).toLocaleString()));
        container.append(card);
      });
      return;
    }
    $('#proposal-list-view').hidden = true;
    $('#proposal-detail-view').hidden = false;
    if (id !== 'new') {
      const proposal = await request(api + '/' + encodeURIComponent(id));
      for (const key of ['title', 'upworkReference', 'offeredBudget', 'approvedBudget']) form.elements[key].value = proposal[key];
      form.elements.proposalLetter.value = proposal.proposalLetter ?? '';
      form.elements.accepted.checked = proposal.accepted;
      proposal.pages.forEach(value => addPage(value));
      showSaved(proposal);
    }
    $('#proposal-fields').disabled = false;
  }

  $('#proposal-add-page').addEventListener('click', () => { addPage('', true); dirty = true; });
  form.addEventListener('input', () => { dirty = true; });
  window.addEventListener('beforeunload', event => { if (dirty) { event.preventDefault(); event.returnValue = ''; } });
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (saving) return;
    const data = { title: form.elements.title.value, upworkReference: form.elements.upworkReference.value,
      offeredBudget: form.elements.offeredBudget.value, approvedBudget: form.elements.approvedBudget.value,
      accepted: form.elements.accepted.checked,
      proposalLetter: form.elements.proposalLetter.value,
      pages: [...$('#proposal-pages').querySelectorAll('input')].map(input => input.value) };
    saving = true; $('#proposal-fields').disabled = true; feedback('Saving…');
    try {
      const creating = id === 'new';
      const proposal = await request(creating ? api : api + '/' + id, creating ? 'POST' : 'PUT', data);
      dirty = false; id = proposal.id;
      if (creating) history.replaceState(null, '', base + '/' + id);
      showSaved(proposal); feedback('Proposal saved.');
    } catch (error) { feedback(error.message || 'Could not save. Your changes are still here.', true); }
    finally { saving = false; $('#proposal-fields').disabled = false; }
  });
  load().catch(error => { $('#proposal-count').textContent = 'Could not load proposals.'; feedback(error.message || 'Could not load proposals. Reload to try again.', true); });
})();
