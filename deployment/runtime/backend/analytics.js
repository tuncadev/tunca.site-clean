const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { isIP } = require('node:net');
const { json, body } = require('./http');

const types = new Set(['page_view', 'navigation', 'click', 'anchor_navigation', 'change',
  'control_change', 'form_start', 'form_submit', 'form_success', 'filter_start', 'filter_apply']);
const destinations = new Set(['email', 'telephone', 'other', 'external', 'internal-resource', 'anchor', 'page']);
function normalizeIP(value) {
  if (typeof value !== 'string' || !isIP(value.trim())) return '';
  value = value.trim().toLowerCase();
  if (isIP(value) === 6) {
    value = new URL('http://[' + value + ']').hostname.slice(1, -1);
    const mapped = value.match(/^::ffff:([a-f0-9]+):([a-f0-9]+)$/);
    if (mapped) {
      const number = parseInt(mapped[1], 16) * 65536 + parseInt(mapped[2], 16);
      return [24, 16, 8, 0].map(shift => (number >>> shift) & 255).join('.');
    }
  }
  return value;
}
const loopback = ip => ip === '::1' || ip.startsWith('127.');

class Analytics {
  constructor(store, env) {
    this.store = store;
    this.env = env;
    this.manifest = null;
    try {
      this.manifest = JSON.parse(fs.readFileSync(path.join(__dirname, '../public/tracking-manifest.json'), 'utf8'));
    } catch { /* Missing build manifest fails closed without breaking the public site. */ }
    this.pages = new Set((this.manifest?.routes || []).map(row => row[1]));
    this.actions = new Set(this.manifest?.actions || []);
    this.minute = 0;
    this.requests = 0;
    this.prunedDay = '';
    store.db.exec(`CREATE TABLE IF NOT EXISTS analytics_daily (
      day TEXT NOT NULL, type TEXT NOT NULL, page TEXT NOT NULL,
      action TEXT NOT NULL, target TEXT NOT NULL, source TEXT NOT NULL, destination TEXT NOT NULL,
      count INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY(day,type,page,action,target,source,destination));`);
    this.increment = store.db.prepare(`INSERT INTO analytics_daily VALUES (?,?,?,?,?,?,?,1)
      ON CONFLICT(day,type,page,action,target,source,destination) DO UPDATE SET count=count+1`);
    if (store.get('analytics.exclusions') === null) {
      store.set('analytics.exclusions', [{ id: crypto.randomUUID(), label: 'Owner IP (default)',
        hash: this.hash('193.22.84.242') }]);
    }
    this.prune();
  }
  hash(ip) {
    return crypto.createHmac('sha256', this.store.key).update('analytics-exclusion:' + ip).digest('hex');
  }
  rules() { return this.store.get('analytics.exclusions') || []; }
  clientIP(req) {
    const peer = normalizeIP(req.socket.remoteAddress);
    // Only an explicitly trusted local reverse proxy may supply this header.
    if (loopback(peer) && this.env.ANALYTICS_TRUST_LOOPBACK_PROXY === 'true') {
      return normalizeIP(req.headers['x-real-ip']);
    }
    return peer;
  }
  excluded(req) {
    let hostname;
    try { hostname = new URL('http://' + req.headers.host).hostname.toLowerCase().replace(/\.$/, ''); }
    catch { return true; }
    const local = hostname === 'localhost' || hostname.endsWith('.localhost') || hostname.endsWith('.local');
    const ip = this.clientIP(req);
    return local || !ip || loopback(ip) || req.headers.dnt === '1' || req.headers['sec-gpc'] === '1' ||
      this.rules().some(rule => rule.hash === this.hash(ip));
  }
  enabled(req) {
    return !!this.manifest && this.env.ANALYTICS_ENABLED !== 'false' && !this.excluded(req);
  }
  prune() {
    const today = new Date().toISOString().slice(0, 10);
    if (this.prunedDay === today) return;
    this.store.db.prepare('DELETE FROM analytics_daily WHERE day < ?')
      .run(new Date(Date.now() - 89 * 86400000).toISOString().slice(0, 10));
    this.prunedDay = today;
  }
  sanitize(event) {
    if (!event || event.version !== 1 || !types.has(event.type) || !this.pages.has(event.page)) return null;
    // Item values and arbitrary client fields are deliberately never persisted.
    const action = this.actions.has(event.action) ? event.action : '';
    if (['click', 'change', 'control_change', 'form_start', 'form_submit', 'form_success', 'filter_start', 'filter_apply'].includes(event.type) && !action) return null;
    return [event.type, event.page, action,
      this.pages.has(event.target) ? event.target : '',
      this.pages.has(event.from) ? event.from : '',
      destinations.has(event.destination) ? event.destination : ''];
  }
  async publicRequest(req, res, pathname) {
    if (pathname === '/api/analytics/policy' && req.method === 'GET') {
      json(res, 200, { enabled: this.enabled(req) }); return;
    }
    if (pathname !== '/api/analytics/events' || req.method !== 'POST') {
      json(res, 404, { error: 'Not found.' }); return;
    }
    if (!this.enabled(req)) { req.resume(); res.writeHead(204, { 'Cache-Control': 'no-store' }); res.end(); return; }
    const minute = Math.floor(Date.now() / 60000);
    if (minute !== this.minute) { this.minute = minute; this.requests = 0; }
    if (++this.requests > 6000) { json(res, 429, { error: 'Try again later.' }); return; }
    // Both production hostnames serve the portfolio. Require the POST origin to
    // match the actual request host, while restricting it to configured site origins.
    const origin = req.headers.origin;
    const allowed = new Set([this.env.SITE_ORIGIN]);
    if (['https://tunca.site', 'https://www.tunca.site'].includes(this.env.SITE_ORIGIN)) {
      allowed.add('https://tunca.site');
      allowed.add('https://www.tunca.site');
    }
    if (!allowed.has(origin) || new URL(origin).host !== req.headers.host?.toLowerCase()) {
      throw new Error('A same-origin JSON request is required.');
    }
    const data = await body(req, origin);
    if (!Array.isArray(data.events) || !data.events.length || data.events.length > 20) throw new Error('Invalid request.');
    const events = data.events.map(event => this.sanitize(event));
    if (events.some(event => !event)) throw new Error('Invalid request.');
    this.prune();
    const day = new Date().toISOString().slice(0, 10);
    this.store.db.exec('BEGIN');
    try {
      for (const event of events) this.increment.run(day, ...event);
      this.store.db.exec('COMMIT');
    } catch (error) { this.store.db.exec('ROLLBACK'); throw error; }
    res.writeHead(204, { 'Cache-Control': 'no-store' }); res.end();
  }
  report(req, days) {
    this.prune();
    days = [7, 30, 90].includes(Number(days)) ? Number(days) : 30;
    const since = new Date(Date.now() - (days - 1) * 86400000).toISOString().slice(0, 10);
    const query = sql => this.store.db.prepare(sql).all(since);
    return { days, enabled: !!this.manifest && this.env.ANALYTICS_ENABLED !== 'false',
      currentRequestExcluded: this.excluded(req), retentionDays: 90,
      pageLabels: this.manifest?.pageLabels || {}, actionLabels: this.manifest?.actionLabels || {},
      publicPages: [...this.pages].sort(),
      exclusions: this.rules().map(({ id, label }) => ({ id, label })),
      totals: query('SELECT type, SUM(count) AS count FROM analytics_daily WHERE day>=? GROUP BY type'),
      calendar: this.store.db.prepare("SELECT day, SUM(CASE WHEN type='page_view' THEN count ELSE 0 END) AS views FROM analytics_daily GROUP BY day ORDER BY day").all(),
      daily: query("SELECT day, SUM(CASE WHEN type='page_view' THEN count ELSE 0 END) AS views, SUM(CASE WHEN type='click' THEN count ELSE 0 END) AS clicks FROM analytics_daily WHERE day>=? GROUP BY day ORDER BY day"),
      pages: query("SELECT page, SUM(count) AS views FROM analytics_daily WHERE day>=? AND type='page_view' GROUP BY page ORDER BY views DESC LIMIT 100"),
      actions: query("SELECT page,action,type,destination,SUM(count) AS count FROM analytics_daily WHERE day>=? AND action!='' GROUP BY page,action,type,destination ORDER BY count DESC LIMIT 100"),
      navigation: query("SELECT page,target,source,type,SUM(count) AS count FROM analytics_daily WHERE day>=? AND (type='navigation' OR (type='click' AND target!='')) GROUP BY page,target,source,type ORDER BY count DESC LIMIT 100") };
  }
  details(params) {
    this.prune();
    const days = [7, 30, 90].includes(Number(params.get('days'))) ? Number(params.get('days')) : 30;
    const groups = { all: [...types], pages: ['page_view'], clicks: ['click'], navigation: ['navigation', 'click', 'anchor_navigation'],
      forms: ['form_start', 'form_submit', 'form_success', 'filter_start', 'filter_apply', 'change', 'control_change'] };
    const kind = Object.hasOwn(groups, params.get('kind')) ? params.get('kind') : 'pages';
    const daily = params.get('daily') === 'true';
    const conditions = ['day>=?', `type IN (${groups[kind].map(() => '?').join(',')})`];
    const values = [new Date(Date.now() - ((params.get('date') ? 90 : days) - 1) * 86400000).toISOString().slice(0, 10), ...groups[kind]];
    if (kind === 'navigation') conditions.push("(type!='click' OR target!='' OR destination IN ('external','email','telephone','anchor','internal-resource','other'))");
    for (const field of ['page', 'action', 'type', 'target', 'source', 'destination']) {
      if (!params.has(field)) continue;
      const value = params.get(field);
      if (value.length > 256) throw new Error('Invalid request.');
      conditions.push(field + '=?'); values.push(value);
    }
    const date = params.get('date');
    if (date) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error('Invalid request.');
      conditions.push('day=?'); values.push(date);
    }
    const where = conditions.join(' AND ');
    const columns = 'page,action,type,target,source,destination' + (daily ? ',day' : '');
    const grouped = `SELECT ${columns},SUM(count) AS count,MIN(day) AS firstDay,MAX(day) AS lastDay FROM analytics_daily WHERE ${where} GROUP BY ${columns}`;
    const totalRows = this.store.db.prepare(`SELECT COUNT(*) AS count FROM (${grouped})`).get(...values).count;
    const limit = 30;
    const requested = Math.max(0, Math.floor(Number(params.get('offset')) || 0));
    const offset = Math.min(requested, Math.max(0, Math.floor((totalRows - 1) / limit) * limit));
    const rows = this.store.db.prepare(grouped + (daily ? ' ORDER BY day DESC,count DESC,' : ' ORDER BY count DESC,') + columns + ' LIMIT ? OFFSET ?').all(...values, limit, offset);
    const total = this.store.db.prepare(`SELECT COALESCE(SUM(count),0) AS count FROM analytics_daily WHERE ${where}`).get(...values).count;
    return { kind, daily, rows, totalRows, total, offset, limit };
  }
  updateRules(method, data) {
    let rules = this.rules();
    if (method === 'DELETE') rules = rules.filter(rule => rule.id !== data.id);
    else {
      const ip = normalizeIP(data.ip);
      const label = typeof data.label === 'string' ? data.label.trim() : '';
      if (!ip || !label || label.length > 60 || !/^[\p{L} _-]+$/u.test(label))
        throw new Error('Enter a valid IP and a label using letters, spaces, hyphens or underscores.');
      if (rules.length >= 100) throw new Error('You can save up to 100 exclusions.');
      const hash = this.hash(ip);
      if (!rules.some(rule => rule.hash === hash)) rules.push({ id: crypto.randomUUID(), label, hash });
    }
    this.store.set('analytics.exclusions', rules);
  }
}
module.exports = { Analytics };
