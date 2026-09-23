(() => {
  const token = location.pathname.split('/')[2];
  const endpoint = '/api/demos/' + encodeURIComponent(token);
  const status = document.querySelector('#status'), retry = document.querySelector('#retry');
  const loading = document.querySelector('#loading');
  const showLoading = active => {
    loading.hidden = !active;
    document.querySelector('main').setAttribute('aria-busy', String(active));
  };
  let timer, busy = false;
  const messages = { pending: 'Preparing your demo…', provisioning: 'We’re making your own copy of the website. This can take a few minutes.',
    ready: 'Your demo is ready.', expired: 'This demo has expired. Ask the sender for a new link.', revoked: 'This demo link has been closed.',
    failed: 'We couldn’t prepare this demo. Ask the sender for a new link.', cleanup_failed: 'This demo is no longer available.' };
  async function refresh(activate = false) {
    if (busy) return; busy = true; retry.hidden = true;
    if (activate) showLoading(true);
    try {
      const response = await fetch(endpoint + (activate ? '/activate' : ''), { method: activate ? 'POST' : 'GET', cache: 'no-store',
        headers: activate ? { 'Content-Type': 'application/json' } : {}, body: activate ? '{}' : undefined });
      const data = await response.json();
      if (!response.ok) throw Error(data.error || 'Could not load the demo.');
      showLoading(['pending', 'provisioning'].includes(data.status));
      status.textContent = messages[data.status] || 'This demo is unavailable.';
      const ready = data.status === 'ready'; document.querySelector('#ready').hidden = !ready;
      if (ready) {
        document.querySelector('#frontend').href = data.frontendUrl;
        document.querySelector('#dashboard').href = data.dashboardUrl;
        document.querySelector('#username').textContent = data.username;
        document.querySelector('#password').textContent = data.password;
        document.querySelector('#expires').textContent = 'Available until ' + new Date(data.expiresAt).toLocaleString();
      }
      clearTimeout(timer);
      if (['pending', 'provisioning', 'ready'].includes(data.status)) timer = setTimeout(() => refresh(data.status === 'pending'), ready ? 30000 : 2500);
    } catch (error) { showLoading(false); status.textContent = error.message; retry.hidden = false; }
    finally { busy = false; }
  }
  document.querySelector('#copy').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(document.querySelector('#password').textContent); document.querySelector('#copy').textContent = 'Copied'; }
    catch { status.textContent = 'Select the password above to copy it.'; }
  });
  retry.addEventListener('click', () => refresh(true));
  refresh(true);
})();
