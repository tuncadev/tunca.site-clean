const crypto = require('node:crypto');
const { body, json } = require('./http');

const apiPath = '/api/dashboard/proposals';
const adminPath = '/admin/upwork/proposals';
const idPattern = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;

function isProposalPage(pathname) {
  const relative = pathname.replace(/\/$/, '').slice(adminPath.length);
  return pathname.startsWith(adminPath) && (relative === '' || relative === '/new' ||
    (relative.startsWith('/') && idPattern.test(relative.slice(1))));
}

class Proposals {
  constructor(store) {
    this.db = store.db;
    this.db.exec(`CREATE TABLE IF NOT EXISTS proposals (
      id TEXT PRIMARY KEY, title TEXT NOT NULL, upwork_reference TEXT NOT NULL DEFAULT '',
      offered_cents INTEGER, accepted INTEGER NOT NULL DEFAULT 0, approved_cents INTEGER,
      pages TEXT NOT NULL DEFAULT '[]', created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL
    )`);
  }

  serialize(row) {
    return { id: row.id, title: row.title, upworkReference: row.upwork_reference,
      offeredBudget: row.offered_cents === null ? '' : (row.offered_cents / 100).toFixed(2),
      accepted: !!row.accepted,
      approvedBudget: row.approved_cents === null ? '' : (row.approved_cents / 100).toFixed(2),
      pages: JSON.parse(row.pages), createdAt: row.created_at, updatedAt: row.updated_at };
  }

  validate(data) {
    const text = (value, label, max) => {
      if (typeof value !== 'string' || value.trim().length > max) throw new Error('Enter a valid ' + label + '.');
      return value.trim();
    };
    const money = (value) => {
      if (value === '') return null;
      if (typeof value !== 'string' || !/^\d+(?:\.\d{1,2})?$/.test(value)) {
        throw new Error('Enter USD budgets as non-negative amounts with up to two decimal places.');
      }
      const [whole, fraction = ''] = value.split('.');
      const cents = Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
      if (!Number.isSafeInteger(cents)) throw new Error('Enter a smaller USD budget.');
      return cents;
    };
    const title = text(data.title, 'title', 300);
    if (!title) throw new Error('Enter a title.');
    const reference = text(data.upworkReference, 'Upwork URL or ID', 4096);
    if (typeof data.accepted !== 'boolean' || !Array.isArray(data.pages)) throw new Error('Invalid request.');
    const pages = data.pages.map(value => {
      if (typeof value !== 'string') throw new Error('Enter full HTTP or HTTPS page URLs.');
      const page = value.trim();
      if (!page) return '';
      let url;
      try { url = new URL(page); } catch { throw new Error('Enter full HTTP or HTTPS page URLs.'); }
      if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) {
        throw new Error('Enter full HTTP or HTTPS page URLs without embedded credentials.');
      }
      return page;
    }).filter(Boolean);
    return { title, reference, offered: money(data.offeredBudget), accepted: Number(data.accepted),
      approved: money(data.approvedBudget), pages: JSON.stringify(pages) };
  }

  async handle(req, res, pathname, origin) {
    if (pathname !== apiPath && !pathname.startsWith(apiPath + '/')) return false;
    const id = pathname === apiPath ? null : pathname.slice(apiPath.length + 1);
    if (id !== null && !idPattern.test(id)) { json(res, 404, { error: 'Proposal not found.' }); return true; }
    const row = id && this.db.prepare('SELECT * FROM proposals WHERE id=?').get(id);
    if (id && !row) { json(res, 404, { error: 'Proposal not found.' }); return true; }
    if (req.method === 'GET') {
      json(res, 200, id ? this.serialize(row) : this.db.prepare('SELECT * FROM proposals ORDER BY updated_at DESC, id').all().map(item => this.serialize(item)));
      return true;
    }
    if ((!id && req.method !== 'POST') || (id && req.method !== 'PUT')) {
      res.setHeader('Allow', id ? 'GET, PUT' : 'GET, POST');
      json(res, 405, { error: 'Method not allowed.' }); return true;
    }
    // No fixed page-count cap; bound the request size instead.
    const data = this.validate(await body(req, origin, 1024 * 1024));
    const now = Date.now();
    const proposalId = id || crypto.randomUUID();
    if (id) {
      this.db.prepare(`UPDATE proposals SET title=?, upwork_reference=?, offered_cents=?, accepted=?,
        approved_cents=?, pages=?, updated_at=? WHERE id=?`).run(
        data.title, data.reference, data.offered, data.accepted, data.approved, data.pages, now, id);
    } else {
      this.db.prepare('INSERT INTO proposals VALUES (?,?,?,?,?,?,?,?,?)').run(
        proposalId, data.title, data.reference, data.offered, data.accepted, data.approved, data.pages, now, now);
    }
    json(res, id ? 200 : 201, this.serialize(this.db.prepare('SELECT * FROM proposals WHERE id=?').get(proposalId)));
    return true;
  }
}

module.exports = { Proposals, isProposalPage };
