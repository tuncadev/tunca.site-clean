(() => {
  const $ = id => document.getElementById(id);
  const titles = { all: 'All activity', pages: 'Pages', clicks: 'Clicks', navigation: 'Navigation', forms: 'Forms & controls' };
  const eventNames = { page_view: 'Page view', click: 'Click', navigation: 'Route change', anchor_navigation: 'Section navigation',
    form_start: 'Form start', form_submit: 'Submit attempt', form_success: 'Confirmed delivery', filter_start: 'Filter start',
    filter_apply: 'Filter applied', change: 'Selection changed', control_change: 'Tab changed' };
  const destinations = { email: 'Email link', telephone: 'Phone link', external: 'External website', anchor: 'Page section',
    'internal-resource': 'Internal resource', other: 'Other link' };
  let report = { pageLabels: {}, actionLabels: {}, publicPages: [] };
  let kind = 'pages', type = '', selected = null, offset = 0, nextOffset = 0, controller;
  const node = (tag, text) => { const item = document.createElement(tag); item.textContent = text; return item; };
  const pageName = path => report.pageLabels[path] || path;
  function pageCell(path) {
    const content = document.createElement('div');
    if (!path) return node('span', '—');
    content.append(node('span', pageName(path)), node('small', path));
    return content;
  }
  function actionCell(row) {
    if (!row.action) return node('span', eventNames[row.type] || row.type);
    const content = document.createElement('div');
    content.append(node('span', report.actionLabels[row.action] || row.action));
    const context = row.action.split('.').slice(0, -1).join(' · ').replaceAll('-', ' ');
    content.append(node('small', context));
    content.title = row.action;
    return content;
  }
  function destinationCell(row) {
    return row.target ? pageCell(row.target) : node('span', destinations[row.destination] || '—');
  }
  function syncSelection() {
    document.querySelectorAll('[data-analytics-kind]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.analyticsKind === kind)));
    document.querySelectorAll('[data-analytics-type]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.analyticsType === type)));
    $('analytics-detail-back').hidden = !selected;
    $('analytics-detail-daily').disabled = !!selected;
    $('analytics-detail-page').disabled = !!selected;
    $('analytics-detail-title').textContent = selected
      ? (selected.action ? report.actionLabels[selected.action] || selected.action : pageName(selected.page)) + ' · daily counts'
      : titles[kind] + ($('analytics-detail-date').value ? ' · ' + $('analytics-detail-date').value + ' (UTC)' : '');
    $('analytics-detail-description').textContent = selected
      ? `On ${pageName(selected.page)} (${selected.page}). All dates use UTC.`
      : kind === 'all' ? 'All recorded event types for the selected date or period, grouped by page and control.'
      : kind === 'navigation' ? 'Link clicks show intended destinations. Route changes show in-page navigation; section navigation has no stored fragment.'
      : kind === 'clicks' ? 'Which control was clicked, on which page, where it led, and on which days. Select “Daily counts” to explore.'
      : kind === 'pages' ? 'Views per page, with the first and latest active day in your selected period. Select “Daily counts” to explore.'
      : 'Form, filter and control events, kept separate by event type.';
  }
  function showRows(result) {
    const container = $('analytics-detail-table'); container.replaceChildren();
    if (!result.rows.length) { container.append(node('p', 'No matching activity. Try a different period or clear the filters.')); return; }
    const table = document.createElement('table');
    const headings = [...(result.daily ? ['Day (UTC)'] : []), 'Page', ...(kind === 'pages' ? [] : ['Button / link / control', 'Event', 'Destination']), ...(['all', 'navigation'].includes(kind) ? ['Previous page'] : []), 'Count', ...(!result.daily ? ['First day', 'Latest day', 'Details'] : [])];
    const head = document.createElement('thead'), header = document.createElement('tr');
    headings.forEach(label => { const cell = node('th', label); cell.scope = 'col'; header.append(cell); }); head.append(header);
    const body = document.createElement('tbody');
    for (const row of result.rows) {
      const tr = document.createElement('tr');
      const values = [...(result.daily ? [row.day] : []), pageCell(row.page),
        ...(kind === 'pages' ? [] : [actionCell(row), eventNames[row.type] || row.type, destinationCell(row)]),
        ...(['all', 'navigation'].includes(kind) ? [pageCell(row.source)] : []), row.count.toLocaleString(),
        ...(!result.daily ? [row.firstDay, row.lastDay] : [])];
      values.forEach(value => { const cell = document.createElement('td'); cell.append(value instanceof Node ? value : document.createTextNode(String(value))); tr.append(cell); });
      if (!result.daily) {
        const cell = document.createElement('td'), button = node('button', 'Daily counts'); button.type = 'button'; button.className = 'secondary';
        button.setAttribute('aria-label', 'Daily counts for ' + (report.actionLabels[row.action] || pageName(row.page)) + ' on ' + row.page);
        button.addEventListener('click', () => {
          selected = row; offset = 0; $('analytics-detail-daily').checked = true; load(); $('analytics-detail-title').focus();
        });
        cell.append(button); tr.append(cell);
      }
      body.append(tr);
    }
    table.append(head, body); container.append(table);
  }
  async function load() {
    controller?.abort(); controller = new AbortController(); const request = controller;
    syncSelection();
    window.dispatchEvent(new Event('analytics:date'));
    const params = new URLSearchParams({ days: $('analytics-period').value, kind, offset,
      daily: String(!!selected || $('analytics-detail-daily').checked) });
    if (type) params.set('type', type);
    if ($('analytics-detail-page').value) params.set('page', $('analytics-detail-page').value);
    if ($('analytics-detail-date').value) params.set('date', $('analytics-detail-date').value);
    if (selected) for (const field of ['page', 'action', 'type', 'target', 'source', 'destination']) params.set(field, selected[field]);
    $('analytics-detail-table').setAttribute('aria-busy', 'true');
    $('analytics-detail-status').textContent = 'Loading breakdown…';
    $('analytics-detail-previous').disabled = true; $('analytics-detail-next').disabled = true;
    try {
      const response = await fetch('/api/dashboard/analytics/details?' + params, { cache: 'no-store', credentials: 'same-origin', signal: request.signal });
      if (!response.ok) throw new Error('Could not load the breakdown. Refresh or sign in again.');
      const result = await response.json();
      if (request !== controller) return;
      showRows(result); offset = result.offset; nextOffset = offset + result.limit;
      $('analytics-detail-status').textContent = `${result.total.toLocaleString()} ${kind === 'pages' ? 'views' : 'events'} · ${result.totalRows.toLocaleString()} ${result.daily ? 'daily rows' : 'groups'} ${$('analytics-detail-date').value ? 'on ' + $('analytics-detail-date').value + ' (UTC)' : 'in the selected period'}`;
      $('analytics-detail-range').textContent = result.totalRows ? `${offset + 1}–${Math.min(nextOffset, result.totalRows)} of ${result.totalRows}` : '0 results';
      $('analytics-detail-previous').disabled = offset === 0; $('analytics-detail-next').disabled = nextOffset >= result.totalRows;
    } catch (error) {
      if (error.name !== 'AbortError') {
        $('analytics-detail-status').textContent = error.message;
        $('analytics-detail-table').replaceChildren(); $('analytics-detail-range').textContent = '';
      }
    } finally { if (request === controller) $('analytics-detail-table').setAttribute('aria-busy', 'false'); }
  }
  function open(nextKind, nextType = '') {
    kind = nextKind; type = nextType; selected = null; offset = 0;
    $('analytics-detail-daily').checked = false;
    load(); $('analytics-explorer').scrollIntoView({ block: 'start' }); $('analytics-detail-title').focus({ preventScroll: true });
  }
  function openDay(day) {
    $('analytics-detail-page').value = '';
    $('analytics-detail-date').value = day;
    open('all');
  }
  window.TuncaAnalyticsExplorer = Object.freeze({ open, openDay });
  document.querySelectorAll('[data-analytics-kind]').forEach(button => button.addEventListener('click', () => open(button.dataset.analyticsKind)));
  for (const id of ['analytics-detail-page', 'analytics-detail-date', 'analytics-detail-daily']) $(id).addEventListener('change', () => { offset = 0; load(); });
  $('analytics-detail-clear').addEventListener('click', () => {
    selected = null; type = ''; offset = 0; $('analytics-detail-page').value = ''; $('analytics-detail-date').value = ''; $('analytics-detail-daily').checked = false; load();
  });
  $('analytics-detail-back').addEventListener('click', () => { selected = null; offset = 0; $('analytics-detail-daily').checked = false; load(); $('analytics-detail-title').focus(); });
  $('analytics-detail-previous').addEventListener('click', () => { offset = Math.max(0, offset - 30); load(); });
  $('analytics-detail-next').addEventListener('click', () => { offset = nextOffset; load(); });
  window.addEventListener('analytics:report', event => {
    report = event.detail;
    const select = $('analytics-detail-page'), chosen = select.value;
    select.replaceChildren(new Option('All pages', ''));
    for (const path of report.publicPages) select.append(new Option(pageName(path) + ' · ' + path, path));
    select.value = chosen;
    $('analytics-detail-date').min = new Date(Date.now() - (report.retentionDays - 1) * 86400000).toISOString().slice(0, 10);
    $('analytics-detail-date').max = new Date().toISOString().slice(0, 10);
    offset = 0; load();
  });
})();
