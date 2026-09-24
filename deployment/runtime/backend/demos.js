const crypto = require('node:crypto');
const { configuration } = require('./demo-config');
const { runWorker } = require('./demo-worker');
const DAY = 24 * 60 * 60 * 1000;
const LEASE = 20 * 60 * 1000;
const hash = token => crypto.createHash('sha256').update(token).digest('hex');
const tokenPattern = /^[A-Za-z0-9_-]{43}$/;
const idPattern = /^[a-f0-9]{32}$/;

class Demos {
  constructor(store, env, options = {}) {
    this.store = store; this.db = store.db; this.config = configuration(env);
    this.siteOrigin = env.SITE_ORIGIN; this.runner = options.runner || runWorker;
    this.now = options.now || Date.now; this.tasks = new Set(); this.sweeping = false;
    this.db.exec(`CREATE TABLE IF NOT EXISTS proposal_demos (
      id TEXT PRIMARY KEY, proposal_id TEXT NOT NULL, token_hash TEXT UNIQUE NOT NULL,
      token_secret TEXT NOT NULL, credentials TEXT NOT NULL, status TEXT NOT NULL,
      created_at INTEGER NOT NULL, activated_at INTEGER, deployed_at INTEGER, expires_at INTEGER,
      lease_until INTEGER NOT NULL DEFAULT 0, final_status TEXT NOT NULL DEFAULT '',
      error TEXT NOT NULL DEFAULT '', attempts INTEGER NOT NULL DEFAULT 0,
      FOREIGN KEY (proposal_id) REFERENCES proposals(id)
    ); CREATE INDEX IF NOT EXISTS proposal_demos_proposal ON proposal_demos(proposal_id);`);
    if (!this.db.prepare('PRAGMA table_info(proposal_demos)').all().some(column => column.name === 'deployed_at')) this.db.exec('ALTER TABLE proposal_demos ADD COLUMN deployed_at INTEGER');
    if (options.start !== false && this.config.enabled) {
      this.timer = setInterval(() => this.sweep().catch(() => {}), 30000); this.timer.unref();
      this.sweep().catch(() => {});
    }
  }
  close() { clearInterval(this.timer); }
  row(id) { return this.db.prepare('SELECT * FROM proposal_demos WHERE id=?').get(id); }
  byToken(token) { return tokenPattern.test(token) ? this.db.prepare('SELECT * FROM proposal_demos WHERE token_hash=?').get(hash(token)) : null; }
  status(row) {
    if (row.final_status === 'revoked') return 'revoked';
    if (row.expires_at && row.expires_at <= this.now() && !['revoked', 'failed', 'cleanup_failed'].includes(row.status)) return 'expired';
    return row.status === 'cleaning' ? (row.final_status || 'expired') : row.status;
  }
  serialize(row, owner = false) {
    const status = owner && row.status === 'cleanup_failed' ? 'cleanup_failed' : this.status(row), ready = status === 'ready' && this.config.enabled;
    const result = { id: row.id, status, createdAt: row.created_at, activatedAt: row.activated_at,
      deployedAt: row.deployed_at, expiresAt: row.expires_at, frontendUrl: ready ? `${this.config.origin}/${row.id}/` : '',
      dashboardUrl: ready ? `${this.config.origin}/${row.id}/${this.config.dashboardSlug}/` : '',
      error: row.error, username: '', password: '', publishedUrl: '' };
    if (owner) result.cleanupStatus = row.status === 'cleanup_failed' ? 'failed'
      : row.status === 'cleaning' ? 'running'
      : row.status === 'provisioning' && row.final_status ? 'queued'
      : ['expired', 'revoked', 'failed'].includes(row.status) ? 'removed'
      : row.status === 'pending' ? 'not_created' : 'available';
    if (ready && row.credentials) Object.assign(result, this.store.unseal(row.credentials));
    if (owner && row.token_secret && ['pending', 'provisioning', 'ready'].includes(status)) result.publishedUrl = `${this.siteOrigin}/demo/${this.store.unseal(row.token_secret)}`;
    return result;
  }
  list(proposalId) {
    return { enabled: this.config.enabled, reason: this.config.reason,
      demos: this.db.prepare('SELECT * FROM proposal_demos WHERE proposal_id=? ORDER BY created_at DESC').all(proposalId).map(row => this.serialize(row, true)) };
  }
  create(proposalId) {
    if (!this.config.enabled) throw new Error('Demo provisioning is not configured.');
    if (!this.db.prepare('SELECT id FROM proposals WHERE id=?').get(proposalId)) throw new Error('Proposal not found.');
    if (this.db.prepare("SELECT COUNT(*) AS n FROM proposal_demos WHERE proposal_id=? AND status='pending'").get(proposalId).n >= 10) throw new Error('Revoke an unused demo link before creating another.');
    const id = crypto.randomBytes(16).toString('hex'), token = crypto.randomBytes(32).toString('base64url');
    const credentials = { username: 'demo', password: crypto.randomBytes(24).toString('base64url') };
    this.db.prepare(`INSERT INTO proposal_demos (id,proposal_id,token_hash,token_secret,credentials,status,created_at)
      VALUES (?,?,?,?,?,'pending',?)`).run(id, proposalId, hash(token), this.store.seal(token), this.store.seal(credentials), this.now());
    return this.serialize(this.row(id), true);
  }
  track(promise) { this.tasks.add(promise); promise.finally(() => this.tasks.delete(promise)).catch(() => {}); }
  async activate(token) {
    if (!this.config.enabled) return { code: 503, error: 'This demo service is not available yet.' };
    let row = this.byToken(token);
    if (!row) return { code: 404, error: 'Demo link not found.' };
    if (row.status === 'pending') {
      this.db.exec('BEGIN IMMEDIATE');
      try {
        row = this.row(row.id);
        const live = this.db.prepare("SELECT COUNT(*) AS n FROM proposal_demos WHERE status IN ('provisioning','ready','cleaning','cleanup_failed')").get().n;
        if (row.status === 'pending' && live >= this.config.maxLive) {
          this.db.exec('ROLLBACK'); return { code: 503, error: 'All demo spaces are in use. Please try this link later.' };
        }
        if (row.status === 'pending') {
          const now = this.now();
          this.db.prepare("UPDATE proposal_demos SET status='provisioning',activated_at=?,lease_until=? WHERE id=? AND status='pending'")
            .run(now, now + LEASE, row.id);
          row = this.row(row.id); this.db.exec('COMMIT');
          this.track(this.provision(row));
        } else this.db.exec('COMMIT');
      } catch (error) { if (this.db.isTransaction) this.db.exec('ROLLBACK'); throw error; }
    }
    return { code: 200, demo: this.serialize(this.row(row.id)) };
  }
  async provision(row) {
    try {
      const result = await this.runner(this.config, 'create', row, this.store.unseal(row.credentials));
      if (!Number.isSafeInteger(result.deployedAt) || result.expiresAt !== result.deployedAt + DAY) throw new Error('Invalid deployment timing.');
      const updated = this.db.prepare("UPDATE proposal_demos SET status='ready',lease_until=0,deployed_at=?,expires_at=? WHERE id=? AND status='provisioning' AND final_status=''")
        .run(result.deployedAt, result.expiresAt, row.id);
      if (!updated.changes) await this.cleanup(row.id, this.row(row.id).final_status || 'expired');
    } catch (error) {
      const diagnostic = error.code ? ` (${error.code})` : '';
      this.db.prepare('UPDATE proposal_demos SET error=? WHERE id=?').run(`The demo could not be prepared${diagnostic}. Ask the sender for a new link.`, row.id);
      await this.cleanup(row.id, this.row(row.id).final_status || 'failed');
    }
  }
  async cleanup(id, finalStatus) {
    const row = this.row(id); if (!row) return;
    const claimed = this.db.prepare("UPDATE proposal_demos SET status='cleaning',final_status=?,lease_until=?,token_secret='' WHERE id=? AND (status!='cleaning' OR lease_until<=?)")
      .run(finalStatus, this.now() + LEASE, id, this.now());
    if (!claimed.changes) return;
    try {
      await this.runner(this.config, 'destroy', row, { username: '', password: '' });
      this.db.prepare('UPDATE proposal_demos SET status=?,credentials=\'\',lease_until=0 WHERE id=?').run(finalStatus, id);
    } catch {
      this.db.prepare("UPDATE proposal_demos SET status='cleanup_failed',attempts=attempts+1,lease_until=? WHERE id=?")
        .run(this.now() + Math.min(3600000, 30000 * 2 ** Math.min(row.attempts, 7)), id);
    }
  }
  async revoke(id) {
    const row = this.row(id); if (!row) return false;
    if (row.status === 'pending') {
      this.db.prepare("UPDATE proposal_demos SET status='revoked',token_secret='',credentials='' WHERE id=?").run(id); return true;
    }
    // Let an in-flight clone finish before cleanup; deny access immediately.
    if (row.status === 'provisioning') {
      this.db.prepare("UPDATE proposal_demos SET final_status='revoked' WHERE id=?").run(id); return true;
    }
    if (!['expired', 'revoked', 'failed'].includes(row.status)) this.track(this.cleanup(id, 'revoked'));
    return true;
  }
  async sweep() {
    if (!this.config.enabled || this.sweeping) return;
    this.sweeping = true;
    try {
      const now = this.now();
      const rows = this.db.prepare(`SELECT * FROM proposal_demos WHERE
        (status='ready' AND expires_at<=?) OR (status IN ('provisioning','cleaning','cleanup_failed') AND lease_until<=?)`).all(now, now);
      for (const row of rows) await this.cleanup(row.id, row.final_status || (row.status === 'provisioning' ? 'failed' : 'expired'));
    } finally { this.sweeping = false; }
  }
  permitted(id) {
    if (!idPattern.test(id) || !this.config.enabled) return false;
    const row = this.row(id); return !!row && row.status === 'ready' && row.expires_at > this.now();
  }
}
module.exports = { Demos, tokenPattern, idPattern, DAY };
