const crypto = require('node:crypto');

function json(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(data));
}

function headers(res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Content-Security-Policy', "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self'; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'");
}

function authorized(req, env) {
  if (!env.DASHBOARD_ADMIN_USER || /[:\r\n]/.test(env.DASHBOARD_ADMIN_USER) || !env.DASHBOARD_ADMIN_PASS) return false;
  const header = req.headers.authorization || '';
  if (!header.startsWith('Basic ') || header.length > 2048) return false;
  const received = Buffer.from(header.slice(6), 'base64').toString();
  const expected = env.DASHBOARD_ADMIN_USER + ':' + env.DASHBOARD_ADMIN_PASS;
  const hash = value => crypto.createHash('sha256').update(value).digest();
  return crypto.timingSafeEqual(hash(received), hash(expected));
}

async function body(req, origin, limit = 16384) {
  if (req.headers.origin !== origin || !req.headers['content-type']?.startsWith('application/json')) {
    throw new Error('A same-origin JSON request is required.');
  }
  let size = 0;
  const chunks = [];
  for await (const chunk of req) {
    size += chunk.length;
    if (size > limit) throw new Error('Request is too large.');
    chunks.push(chunk);
  }
  const data = JSON.parse(Buffer.concat(chunks).toString());
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('Invalid request.');
  return data;
}

function callbackPage(res, status, text, dashboardPath) {
  // Only static application messages reach this page; never reflect OAuth query values.
  const escaped = text.replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
  res.writeHead(status, { 'Content-Type': 'text/html; charset=utf-8' });
  res.end('<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Upwork connection · Tunca</title><body><main><h1>Upwork connection</h1><p>' + escaped + '</p><p><a href="' + dashboardPath + '">Open your dashboard</a></p></main></body></html>');
}

module.exports = { json, headers, authorized, body, callbackPage };
