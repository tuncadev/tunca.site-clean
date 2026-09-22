const nodemailer = require('nodemailer');
const { enquiryEmail } = require('./enquiry-email');

class Monitor {
  constructor(store, upwork, env) {
    this.store = store; this.upwork = upwork; this.env = env; this.running = false;
    this.mailer = env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASSWORD && env.SMTP_FROM
      ? nodemailer.createTransport({ host: env.SMTP_HOST, port: Number(env.SMTP_PORT || 465),
        secure: env.SMTP_SECURE !== 'false', requireTLS: true,
        auth: { user: env.SMTP_USER, pass: env.SMTP_PASSWORD },
        connectionTimeout: 15000, socketTimeout: 20000, disableFileAccess: true, disableUrlAccess: true }) : null;
  }

  async runSearch(search) {
    try {
      const jobs = await this.upwork.search(search.expression);
      this.store.db.exec('BEGIN IMMEDIATE');
      try {
        for (const job of jobs) {
          const url = typeof job.ciphertext === 'string' && /^~?[a-zA-Z0-9_-]+$/.test(job.ciphertext)
            ? 'https://www.upwork.com/jobs/' + encodeURIComponent(job.ciphertext) : '';
          const result = this.store.db.prepare('INSERT OR IGNORE INTO jobs VALUES (?,?,?,?,?,?)').run(
            String(job.id), String(job.title).slice(0, 500), url, String(job.description || '').slice(0, 4000), search.label, Date.now());
          if (result.changes && search.last_run) this.store.notify('New match: ' + String(job.title).slice(0, 150),
            'Saved search: ' + search.label + '\n\n' + String(job.description || '').slice(0, 700), url, true);
        }
        this.store.db.prepare("UPDATE searches SET last_run=?, last_error='' WHERE id=?").run(Date.now(), search.id);
        this.store.db.exec('COMMIT');
      } catch (error) { this.store.db.exec('ROLLBACK'); throw error; }
    } catch {
      this.store.db.prepare('UPDATE searches SET last_error=? WHERE id=?').run(
        'Search failed. Check the expression, Upwork connection and approved API permissions. It will retry on the saved interval.', search.id);
      this.store.set('search.retry.' + search.id, Date.now() + search.interval_minutes * 60000);
    }
  }

  async email() {
    if (!this.mailer) return;
    const rows = this.store.db.prepare("SELECT * FROM notifications WHERE email_status='pending' AND retry_at<=? ORDER BY created_at LIMIT 10").all(Date.now());
    for (const row of rows) {
      if (!row.enquiry_id && !this.env.ALERT_EMAIL) continue;
      try {
        const details = row.enquiry_id ? enquiryEmail(this.store, row.enquiry_id, this.env) : {};
        const result = await this.mailer.sendMail({ from: this.env.SMTP_FROM, to: this.env.ALERT_EMAIL,
          subject: row.title.replace(/[\r\n]/g, ' '), text: row.message + '\n\n' + row.url + '\n\nDashboard: ' + this.env.SITE_ORIGIN + this.env.DASHBOARD_PATH,
          messageId: '<' + row.id + '@tunca.site>', ...details });
        if (!result.accepted?.length) throw new Error('Recipient not accepted');
        this.store.db.prepare("UPDATE notifications SET email_status='sent' WHERE id=?").run(row.id);
      } catch {
        const attempts = row.attempts + 1;
        this.store.db.prepare('UPDATE notifications SET email_status=?,attempts=?,retry_at=? WHERE id=?')
          .run(attempts >= 5 ? 'failed' : 'pending', attempts, Date.now() + 60000 * 2 ** attempts, row.id);
      }
    }
  }

  async tick() {
    if (this.running) return;
    this.running = true;
    try {
      if (this.upwork.configured && this.upwork.connected) {
        const searches = this.store.db.prepare('SELECT * FROM searches WHERE enabled=1').all();
        for (const search of searches) {
          const retry = this.store.get('search.retry.' + search.id) || 0;
          if (Date.now() >= Math.max(retry, search.last_run + search.interval_minutes * 60000)) await this.runSearch(search);
        }
      }
      await this.email();
    } finally { this.running = false; }
  }

  start() {
    this.timer = setInterval(() => this.tick().catch(() => console.error('Dashboard monitor failed; see saved search status.')), 60000);
    this.timer.unref();
  }
}

module.exports = { Monitor };
