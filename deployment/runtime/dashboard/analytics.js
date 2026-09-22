(() => {
  const $ = id => document.getElementById(id);
  const node = (tag, text) => { const result = document.createElement(tag); result.textContent = text; return result; };
  let loading = false;
  async function api(path, method = 'GET', data) {
    const response = await fetch('/api/dashboard/analytics' + path, {
      method, cache: 'no-store', credentials: 'same-origin',
      headers: data ? { 'Content-Type': 'application/json' } : {},
      body: data ? JSON.stringify(data) : undefined,
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'Unable to load analytics.');
    return result;
  }
  function table(id, headings, rows) {
    const container = $(id); container.replaceChildren();
    if (!rows.length) { container.append(node('p', 'No activity recorded in this period.')); return; }
    const table = document.createElement('table');
    const head = document.createElement('thead'); const tr = document.createElement('tr');
    headings.forEach(text => { const th = node('th', text); th.scope = 'col'; tr.append(th); }); head.append(tr);
    const body = document.createElement('tbody');
    rows.forEach(values => { const row = document.createElement('tr'); values.forEach(value => row.append(node('td', value))); body.append(row); });
    table.append(head, body); container.append(table);
  }
  async function load() {
    if (loading) return;
    loading = true; $('analytics-refresh').disabled = true;
    try {
      const report = await api('?days=' + $('analytics-period').value);
      $('analytics-status').textContent = !report.enabled ? 'Collection is disabled or its build manifest is unavailable.' :
        report.currentRequestExcluded ? 'Collection is active. Your current request is excluded; your own visits will not appear.' : 'Collection is active. Non-excluded public page activity appears here after refresh.';
      $('overview-analytics-status').textContent = report.enabled ? 'Connected' : 'Disabled';
      $('overview-tracking-status').textContent = report.enabled ? 'Connected' : 'Disabled';
      const totals = Object.fromEntries(report.totals.map(row => [row.type, row.count]));
      $('overview-analytics-summary').textContent = `${(totals.page_view || 0).toLocaleString()} page views · ${(totals.click || 0).toLocaleString()} clicks in ${report.days} days`;
      $('analytics-totals').replaceChildren();
      for (const [key, label] of [['page_view', 'Page views'], ['click', 'Clicks'], ['navigation', 'Route changes'], ['form_start', 'Form starts'], ['form_submit', 'Submit attempts'], ['form_success', 'Confirmed deliveries']]) {
        const card = node('button', ''); card.type = 'button'; card.className = 'analytics-metric';
        card.dataset.analyticsType = key; card.setAttribute('aria-controls', 'analytics-explorer');
        card.append(node('strong', (totals[key] || 0).toLocaleString()), node('span', label), node('small', 'View details →'));
        card.addEventListener('click', () => window.TuncaAnalyticsExplorer.open(key === 'page_view' ? 'pages' : key === 'click' ? 'clicks' : key === 'navigation' ? 'navigation' : 'forms', key));
        $('analytics-totals').append(card);
      }
      const days = [];
      for (let offset = report.days - 1; offset >= 0; offset--) {
        const day = new Date(Date.now() - offset * 86400000).toISOString().slice(0, 10);
        const row = report.daily.find(row => row.day === day);
        days.push([day, row?.views || 0, row?.clicks || 0]);
      }
      table('analytics-daily', ['Day (UTC)', 'Views', 'Clicks'], days);
      window.dispatchEvent(new CustomEvent('analytics:report', { detail: report }));
      $('analytics-exclusions').replaceChildren();
      report.exclusions.forEach(rule => {
        const row = node('div', ''); row.className = 'actions'; row.append(node('span', rule.label));
        const remove = node('button', 'Remove'); remove.type = 'button'; remove.className = 'secondary';
        remove.addEventListener('click', async () => {
          remove.disabled = true;
          try { await api('/exclusions', 'DELETE', { id: rule.id }); await load(); }
          catch (error) { $('analytics-status').textContent = error.message; remove.disabled = false; }
        });
        row.append(remove); $('analytics-exclusions').append(row);
      });
    } catch (error) { $('analytics-status').textContent = error.message; }
    finally { loading = false; $('analytics-refresh').disabled = false; }
  }
  $('analytics-refresh').addEventListener('click', load);
  $('analytics-period').addEventListener('change', load);
  $('analytics-exclusion-form').addEventListener('submit', async event => {
    event.preventDefault(); const form = event.currentTarget; const button = form.querySelector('button'); button.disabled = true;
    try { await api('/exclusions', 'POST', { label: form.elements.label.value, ip: form.elements.ip.value }); form.reset(); await load(); }
    catch (error) { $('analytics-status').textContent = error.message; }
    finally { form.elements.ip.value = ''; button.disabled = false; }
  });
  const browser = $('analytics-browser-exclusion');
  try { browser.checked = localStorage.getItem('tunca-analytics-opt-out') === '1'; } catch {}
  browser.addEventListener('change', () => {
    try { localStorage.setItem('tunca-analytics-opt-out', browser.checked ? '1' : '0'); }
    catch { browser.checked = false; $('analytics-status').textContent = 'Your browser could not save this preference.'; }
  });
  load();
})();
