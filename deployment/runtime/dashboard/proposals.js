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

  let demoProposalId = '';
  let demos = [];
  let demoEnabled = false;
  let demoLoading = false;
  let demoMutating = false;
  let demoTimer;
  let demoSignature = '';
  let demoMutationVersion = 0;
  let demoRefreshError = false;
  const demoStatuses = {
    pending: 'Not deployed', provisioning: 'Preparing demo', ready: 'Ready',
    failed: 'Setup failed', expired: 'Expired', revoked: 'Revoked', cleanup_failed: 'Cleanup needs attention'
  };
  const demoTerminal = new Set(['failed', 'expired', 'revoked', 'cleanup_failed']);

  function demoFeedback(message, error = false) {
    const output = $('#proposal-demo-feedback');
    output.textContent = message;
    output.classList.toggle('error', error);
  }

  function demoDate(value) {
    if (!value) return '';
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? '' : date.toLocaleString();
  }

  function demoUrl(value) {
    if (typeof value !== 'string' || !value) return '';
    try {
      const url = new URL(value);
      return ['https:', 'http:'].includes(url.protocol) && !url.username && !url.password ? url.href : '';
    } catch { return ''; }
  }

  function demoAction(label, handler) {
    const button = node('button', label, 'secondary');
    button.type = 'button';
    button.addEventListener('click', handler);
    return button;
  }

  function demoLink(label, value) {
    const url = demoUrl(value);
    if (!url) return null;
    const link = node('a', label);
    link.href = url; link.target = '_blank'; link.rel = 'noopener noreferrer';
    return link;
  }

  async function copyDemoText(value, success, fallbackInput) {
    try {
      await navigator.clipboard.writeText(value);
      demoFeedback(success);
    } catch {
      if (fallbackInput) { fallbackInput.focus(); fallbackInput.select(); }
      demoFeedback('Could not access the clipboard. Select and copy the text manually.', true);
    }
  }

  function renderDemos() {
    const signature = JSON.stringify(demos);
    if (signature === demoSignature) return;
    // Keep focus, credential disclosure and selected link text during unchanged polling.
    demoSignature = signature;
    const list = $('#proposal-demo-list');
    list.replaceChildren();
    if (!demos.length) {
      list.append(node('p', 'No demo links yet.', 'proposal-demo-empty'));
      return;
    }
    demos.forEach(demo => {
      const card = node('article', undefined, 'proposal-demo-card');
      const heading = node('div', undefined, 'proposal-demo-card-heading');
      const title = node('h3', 'Demo ' + String(demo.id).slice(0, 8));
      const badge = node('span', demoStatuses[demo.status] || 'Unknown status', 'badge');
      if (demo.status === 'ready') badge.classList.add('is-connected');
      heading.append(title, badge); card.append(heading);
      const dates = node('dl', undefined, 'proposal-demo-dates');
      const addDate = (label, value) => {
        const text = demoDate(value);
        if (text) dates.append(node('dt', label), node('dd', text));
      };
      addDate('Link created', demo.createdAt);
      addDate('First visit / activation requested', demo.activatedAt);
      addDate('Deployed', demo.deployedAt);
      addDate('Expires', demo.expiresAt);
      card.append(dates);
      if (demo.status === 'pending') card.append(node('p', 'Not deployed yet. Opening the share link requests deployment; the 24-hour clock starts only after deployment succeeds.', 'proposal-demo-note'));
      if (demo.status === 'provisioning') card.append(node('p', 'Preparing the WordPress files and database. The 24-hour clock starts after deployment succeeds. This status updates automatically.', 'proposal-demo-note'));
      if (demo.status === 'cleanup_failed') card.append(node('p', 'The demo is unavailable, but its files or database still need cleanup.', 'proposal-demo-note'));
      const cleanupMessages = {
        queued: 'Deletion queued. Access is blocked; files and database will be removed when setup stops.',
        running: 'Deleting demo files, database and database user…',
        removed: 'Demo data removed. No instance files, database or database user remain.',
      };
      if (cleanupMessages[demo.cleanupStatus]) card.append(node('p', cleanupMessages[demo.cleanupStatus], 'proposal-demo-note'));
      if (demo.error) card.append(node('p', String(demo.error), 'proposal-demo-error'));
      const shareUrl = demoUrl(demo.publishedUrl);
      if (shareUrl && !demoTerminal.has(demo.status)) {
        const label = node('label', 'Proposal share link', 'proposal-demo-share');
        const input = document.createElement('input');
        input.type = 'url'; input.readOnly = true; input.value = shareUrl;
        input.setAttribute('aria-label', 'Demo proposal share link');
        label.append(input); card.append(label);
        const actions = node('div', undefined, 'proposal-demo-actions');
        actions.append(demoAction('Copy link', () => copyDemoText(shareUrl, 'Demo link copied.', input)));
        const open = demoLink(demo.status === 'pending' ? 'Open and deploy demo ↗' : 'Open share link ↗', shareUrl);
        if (open) actions.append(open);
        card.append(actions);
      }
      if (demo.status === 'ready') {
        const destinations = node('div', undefined, 'proposal-demo-actions');
        for (const [label, url] of [['View frontend ↗', demo.frontendUrl], ['Open WP dashboard ↗', demo.dashboardUrl]]) {
          const link = demoLink(label, url);
          if (link) destinations.append(link);
        }
        card.append(destinations);
        if (demo.username || demo.password) {
          const credentials = node('details', undefined, 'proposal-demo-credentials');
          credentials.append(node('summary', 'Temporary WordPress credentials'));
          credentials.append(node('p', 'Owner view only. These credentials belong to this demo and expire with it.', 'proposal-demo-note'));
          const fields = node('div', undefined, 'proposal-demo-credential-fields');
          for (const [labelText, value, secret] of [['Username', demo.username, false], ['Password', demo.password, true]]) {
            if (!value) continue;
            const label = node('label', labelText);
            const input = document.createElement('input');
            input.type = secret ? 'password' : 'text'; input.value = value; input.readOnly = true;
            input.autocomplete = 'off'; input.spellcheck = false;
            label.append(input); fields.append(label);
            if (secret) {
              const reveal = demoAction('Show password', () => {
                const show = input.type === 'password';
                input.type = show ? 'text' : 'password';
                reveal.textContent = show ? 'Hide password' : 'Show password';
                reveal.setAttribute('aria-pressed', String(show));
              });
              reveal.setAttribute('aria-pressed', 'false');
              fields.append(reveal);
              credentials.addEventListener('toggle', () => {
                if (!credentials.open) { input.type = 'password'; reveal.textContent = 'Show password'; reveal.setAttribute('aria-pressed', 'false'); }
              });
            }
            fields.append(demoAction('Copy ' + labelText.toLowerCase(), () => copyDemoText(String(value), labelText + ' copied.', input)));
          }
          credentials.append(fields); card.append(credentials);
        }
      }
      const cleanupBusy = ['queued', 'running'].includes(demo.cleanupStatus);
      const actions = [];
      if (!cleanupBusy && ['pending', 'provisioning', 'ready'].includes(demo.status)) actions.push(false);
      if (['available', 'failed'].includes(demo.cleanupStatus)) actions.push(true);
      if (/^[a-f0-9]{32}$/i.test(demo.id)) for (const deleting of actions) {
        const action = demoAction(deleting ? 'Delete demo data' : 'Revoke demo link', async () => {
          const confirmation = deleting
            ? 'Permanently delete this demo’s files, uploads, database and database user? Visitors will lose access and the link cannot be reused. The blueprint and proposal will be kept.'
            : 'Revoke this demo link? Visitors will lose access, its files and database will be removed, and this link cannot be started again.';
          if (demoMutating || !window.confirm(confirmation)) return;
          demoMutationVersion++;
          demoMutating = true; action.disabled = true; $('#proposal-demo-create').disabled = true;
          clearTimeout(demoTimer); demoFeedback(deleting ? 'Requesting demo data deletion…' : 'Revoking demo link…');
          try {
            await request('/api/dashboard/demos/' + encodeURIComponent(demo.id) + '/revoke', 'POST', {});
            demoFeedback(deleting ? 'Deletion requested. Cleanup status is shown below.' : 'Demo link revoked. Cleanup status is shown below.');
            await refreshDemos(true);
          } catch (error) { demoFeedback(error.message || 'Could not remove the demo.', true); }
          finally { demoMutating = false; action.disabled = false; $('#proposal-demo-create').disabled = !demoEnabled; scheduleDemos(); }
        });
        action.classList.add('proposal-demo-revoke'); card.append(action);
      }
      list.append(card);
    });
  }

  function scheduleDemos() {
    clearTimeout(demoTimer);
    if (!demoProposalId || document.hidden || demoMutating) return;
    const interval = demos.some(demo => demo.status === 'provisioning' || ['queued', 'running'].includes(demo.cleanupStatus)) ? 5000 : 15000;
    demoTimer = setTimeout(() => refreshDemos(), interval);
  }

  async function refreshDemos(afterMutation = false) {
    if (!demoProposalId || demoLoading || (demoMutating && !afterMutation)) return;
    demoLoading = true;
    const version = demoMutationVersion;
    try {
      const result = await request(api + '/' + encodeURIComponent(demoProposalId) + '/demos');
      if (version !== demoMutationVersion) return;
      if (demoRefreshError) { demoFeedback(''); demoRefreshError = false; }
      demoEnabled = result.enabled === true;
      demos = Array.isArray(result.demos) ? result.demos : [];
      $('#proposal-demo-availability').textContent = demoEnabled ? '' : (result.reason || 'Demo creation is not configured for this environment yet.');
      $('#proposal-demo-create').disabled = !demoEnabled || demoMutating;
      renderDemos();
    } catch (error) {
      if (version !== demoMutationVersion) return;
      demoRefreshError = true;
      demoFeedback(error.message || 'Could not refresh demo links. Retrying shortly.', true);
    } finally { demoLoading = false; scheduleDemos(); }
  }

  function enableProposalDemos(proposalId) {
    if (demoProposalId === proposalId) return;
    demoProposalId = proposalId;
    $('#proposal-demo-availability').textContent = 'Loading demo links…';
    refreshDemos();
  }

  $('#proposal-demo-create').addEventListener('click', async () => {
    if (!demoProposalId || !demoEnabled || demoMutating) return;
    demoMutationVersion++;
    demoRefreshError = false;
    demoMutating = true; $('#proposal-demo-create').disabled = true;
    clearTimeout(demoTimer); demoFeedback('Creating demo link…');
    try {
      const demo = await request(api + '/' + encodeURIComponent(demoProposalId) + '/demos', 'POST', {});
      demos = [demo, ...demos.filter(item => item.id !== demo.id)]; renderDemos();
      demoFeedback('Demo link created. Copy it into your proposal; the first visit requests deployment and the 24-hour clock starts once deployment succeeds.');
    } catch (error) { demoFeedback(error.message || 'Could not create the demo link.', true); }
    finally { demoMutating = false; $('#proposal-demo-create').disabled = !demoEnabled; scheduleDemos(); }
  });
  document.addEventListener('visibilitychange', () => {
    clearTimeout(demoTimer);
    if (!document.hidden && demoProposalId) refreshDemos();
  });
  window.addEventListener('pagehide', () => clearTimeout(demoTimer));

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
    enableProposalDemos(proposal.id);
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
