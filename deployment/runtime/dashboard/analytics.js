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
  const todayUTC = () => new Date().toISOString().slice(0, 10);
  let month = todayUTC().slice(0, 7), calendarReport;
  function renderCalendar() {
    if (!calendarReport) return;
    const today = todayUTC();
    const firstDay = new Date(Date.now() - (calendarReport.retentionDays - 1) * 86400000).toISOString().slice(0, 10);
    const [year, monthNumber] = month.split('-').map(Number);
    const start = new Date(Date.UTC(year, monthNumber - 1, 1));
    const count = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
    const rows = new Map(calendarReport.calendar.map(row => [row.day, row.views]));
    const container = $('analytics-daily'); container.replaceChildren();
    $('analytics-month').textContent = start.toLocaleDateString('en', { month: 'long', year: 'numeric', timeZone: 'UTC' });
    $('analytics-month-previous').disabled = month <= firstDay.slice(0, 7);
    $('analytics-month-next').disabled = month >= today.slice(0, 7);
    $('analytics-month-current').disabled = month === today.slice(0, 7);
    for (const label of ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']) {
      const heading = node('span', label); heading.className = 'analytics-weekday'; container.append(heading);
    }
    for (let blank = 0; blank < (start.getUTCDay() + 6) % 7; blank++) {
      const spacer = node('span', ''); spacer.setAttribute('aria-hidden', 'true'); container.append(spacer);
    }
    let total = 0;
    for (let number = 1; number <= count; number++) {
      const day = `${month}-${String(number).padStart(2, '0')}`;
      const available = day >= firstDay && day <= today;
      const views = rows.get(day) || 0;
      if (available) total += views;
      const button = node('button', ''); button.type = 'button'; button.className = 'analytics-calendar-day';
      button.disabled = !available; button.dataset.analyticsDay = day;
      button.setAttribute('aria-controls', 'analytics-explorer');
      button.setAttribute('aria-pressed', String($('analytics-detail-date').value === day));
      button.setAttribute('aria-label', `${day}: ${available ? views.toLocaleString() + ' page views. Show activity' : 'Unavailable'}`);
      if (day === today) button.setAttribute('aria-current', 'date');
      button.append(node('span', number), node('strong', available ? views.toLocaleString() : '—'), node('small', 'views'));
      button.addEventListener('click', () => window.TuncaAnalyticsExplorer.openDay(day));
      container.append(button);
    }
    $('analytics-month-total').textContent = `${total.toLocaleString()} page views${month === today.slice(0, 7) ? ' so far this month' : ' in this month'}${month === firstDay.slice(0, 7) ? ' · retained dates only' : ''}`;
  }
  function moveMonth(offset) {
    const [year, number] = month.split('-').map(Number);
    month = new Date(Date.UTC(year, number - 1 + offset, 1)).toISOString().slice(0, 7);
    renderCalendar();
  }
  $('analytics-month-previous').addEventListener('click', () => moveMonth(-1));
  $('analytics-month-next').addEventListener('click', () => moveMonth(1));
  $('analytics-month-current').addEventListener('click', () => { month = todayUTC().slice(0, 7); renderCalendar(); });
  window.addEventListener('analytics:date', () => {
    document.querySelectorAll('[data-analytics-day]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.analyticsDay === $('analytics-detail-date').value)));
  });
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
      calendarReport = report; renderCalendar();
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
