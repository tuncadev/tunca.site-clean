const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { DatabaseSync } = require('node:sqlite');

class Store {
  constructor(directory, encryptionKey) {
    if (!/^[a-f0-9]{64}$/i.test(encryptionKey || '')) throw new Error('Backend encryption key is required.');
    this.key = Buffer.from(encryptionKey, 'hex');
    fs.mkdirSync(directory, { recursive: true, mode: 0o700 });
    this.db = new DatabaseSync(path.join(directory, 'dashboard.sqlite'));
    fs.chmodSync(path.join(directory, 'dashboard.sqlite'), 0o600);
    this.db.exec(`PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000;
      CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS searches (id TEXT PRIMARY KEY, label TEXT NOT NULL, expression TEXT NOT NULL,
        enabled INTEGER NOT NULL DEFAULT 0, interval_minutes INTEGER NOT NULL DEFAULT 60,
        last_run INTEGER NOT NULL DEFAULT 0, last_error TEXT NOT NULL DEFAULT '');
      CREATE TABLE IF NOT EXISTS jobs (id TEXT PRIMARY KEY, title TEXT NOT NULL, url TEXT NOT NULL,
        description TEXT NOT NULL, search_label TEXT NOT NULL, found_at INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS notifications (id TEXT PRIMARY KEY, title TEXT NOT NULL, message TEXT NOT NULL,
        url TEXT NOT NULL DEFAULT '', created_at INTEGER NOT NULL, read_at INTEGER,
        email_status TEXT NOT NULL DEFAULT 'none', attempts INTEGER NOT NULL DEFAULT 0, retry_at INTEGER NOT NULL DEFAULT 0);`);
    if (!this.db.prepare('PRAGMA table_info(notifications)').all().some(column => column.name === 'enquiry_id')) {
      this.db.exec('ALTER TABLE notifications ADD COLUMN enquiry_id TEXT');
    }
  }

  get(key) {
    const row = this.db.prepare('SELECT value FROM settings WHERE key=?').get(key);
    return row ? JSON.parse(row.value) : null;
  }

  set(key, value) {
    this.db.prepare('INSERT OR REPLACE INTO settings VALUES (?, ?)').run(key, JSON.stringify(value));
  }

  remove(key) { this.db.prepare('DELETE FROM settings WHERE key=?').run(key); }

  seal(value) {
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv('aes-256-gcm', this.key, iv);
    const encrypted = Buffer.concat([cipher.update(JSON.stringify(value)), cipher.final()]);
    return [iv, cipher.getAuthTag(), encrypted].map(part => part.toString('base64')).join('.');
  }

  unseal(value) {
    const [iv, tag, encrypted] = value.split('.').map(part => Buffer.from(part, 'base64'));
    const cipher = crypto.createDecipheriv('aes-256-gcm', this.key, iv);
    cipher.setAuthTag(tag);
    return JSON.parse(Buffer.concat([cipher.update(encrypted), cipher.final()]).toString());
  }

  notify(title, message, url = '', email = false, enquiryId = null) {
    this.db.prepare('INSERT INTO notifications (id,title,message,url,created_at,email_status,enquiry_id) VALUES (?,?,?,?,?,?,?)')
      .run(crypto.randomUUID(), title, message, url, Date.now(), email ? 'pending' : 'none', enquiryId);
  }
}

module.exports = { Store };
