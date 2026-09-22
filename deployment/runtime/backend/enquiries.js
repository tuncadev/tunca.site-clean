const crypto = require('node:crypto');
const { body, json } = require('./http');
const { validateEnquiry, InvalidEnquiry } = require('./enquiry-schema');

class Enquiries {
  constructor(store, env, clientIP) {
    this.store = store; this.env = env; this.clientIP = clientIP;
    store.db.exec(`CREATE TABLE IF NOT EXISTS enquiries (
      id TEXT PRIMARY KEY, created_at INTEGER NOT NULL, status TEXT NOT NULL DEFAULT 'new',
      form TEXT NOT NULL, kind TEXT NOT NULL, payload TEXT NOT NULL, fingerprint TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS enquiry_limits (key TEXT PRIMARY KEY, count INTEGER NOT NULL, expires_at INTEGER NOT NULL);`);
  }
  hash(value) { return crypto.createHmac('sha256', this.store.key).update('enquiry:' + value).digest('hex'); }
  limit(req) {
    const now = Date.now();
    this.store.db.prepare('DELETE FROM enquiry_limits WHERE expires_at <= ?').run(now);
    const ip = this.clientIP(req);
    if (!ip) return false;
    const keys = [[this.hash(ip), 12], ['global', 200]];
    for (const [key, max] of keys) {
      const row = this.store.db.prepare('SELECT count FROM enquiry_limits WHERE key=?').get(key);
      if ((row?.count || 0) >= max) return false;
    }
    for (const [key] of keys) this.store.db.prepare(`INSERT INTO enquiry_limits VALUES (?,1,?)
      ON CONFLICT(key) DO UPDATE SET count=count+1`).run(key, now + 3600000);
    return true;
  }
  async receive(req, res) {
    if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); json(res, 405, { code: 'method' }); return; }
    const origin = req.headers.origin;
    const allowed = new Set([this.env.SITE_ORIGIN]);
    if (['https://tunca.site', 'https://www.tunca.site'].includes(this.env.SITE_ORIGIN)) {
      allowed.add('https://tunca.site'); allowed.add('https://www.tunca.site');
    }
    if (!allowed.has(origin) || new URL(origin).host !== req.headers.host?.toLowerCase()) {
      json(res, 403, { code: 'origin' }); return;
    }
    if (!this.limit(req)) { res.setHeader('Retry-After', '3600'); json(res, 429, { code: 'rate' }); return; }
    let data, payload;
    try {
      data = await body(req, origin, 65536);
      // Honeypot: accept silently without retaining spam or sending notifications.
      if (typeof data.companyFax === 'string' && data.companyFax.trim()) { json(res, 201, { ok: true }); return; }
      if (typeof data.requestId !== 'string' || !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(data.requestId)) throw new InvalidEnquiry();
      payload = validateEnquiry(data);
    } catch { json(res, 400, { code: 'validation' }); return; }
    const fingerprint = this.hash(JSON.stringify(payload));
    const existing = this.store.db.prepare('SELECT fingerprint FROM enquiries WHERE id=?').get(data.requestId);
    if (existing) { json(res, existing.fingerprint === fingerprint ? 200 : 409, { ok: existing.fingerprint === fingerprint, code: 'duplicate' }); return; }
    this.store.db.exec('BEGIN');
    try {
      this.store.db.prepare('INSERT INTO enquiries (id,created_at,form,kind,payload,fingerprint) VALUES (?,?,?,?,?,?)')
        .run(data.requestId, Date.now(), payload.form, payload.kind || 'contact', this.store.seal(payload), fingerprint);
      this.store.notify('New website enquiry', 'A new message is available in Submissions.', '', true, data.requestId);
      this.store.db.exec('COMMIT');
    } catch (error) { this.store.db.exec('ROLLBACK'); throw error; }
    json(res, 201, { ok: true });
  }
  list(params) {
    const status = params.get('status') || 'all';
    if (!['all', 'new', 'read', 'archived'].includes(status)) throw new Error('Choose a valid enquiry status.');
    const page = Math.max(1, Math.min(100000, Number.parseInt(params.get('page') || '1', 10) || 1));
    const where = status === 'all' ? '' : ' WHERE status=?';
    const args = status === 'all' ? [] : [status];
    const total = this.store.db.prepare('SELECT COUNT(*) AS count FROM enquiries' + where).get(...args).count;
    const rows = this.store.db.prepare('SELECT id,created_at,status,payload FROM enquiries' + where + ' ORDER BY created_at DESC LIMIT 25 OFFSET ?').all(...args, (page - 1) * 25);
    const counts = { all: 0, new: 0, read: 0, archived: 0 };
    for (const row of this.store.db.prepare('SELECT status, COUNT(*) AS count FROM enquiries GROUP BY status').all()) {
      counts[row.status] = row.count; counts.all += row.count;
    }
    return { counts, total, page, pages: Math.max(1, Math.ceil(total / 25)), items: rows.map(({ payload, ...row }) => ({ ...row, content: this.store.unseal(payload) })) };
  }
  update(data) {
    if (typeof data.id !== 'string' || !['new', 'read', 'archived'].includes(data.status)) throw new Error('Choose a valid enquiry and status.');
    const result = this.store.db.prepare('UPDATE enquiries SET status=? WHERE id=?').run(data.status, data.id);
    if (!result.changes) throw new Error('Choose an existing enquiry.');
  }
}
module.exports = { Enquiries };
