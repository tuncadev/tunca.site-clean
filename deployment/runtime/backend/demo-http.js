const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { body, json } = require('./http');
const { tokenPattern, idPattern } = require('./demos');
const uuid = '[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}';
const equal = (left, right) => crypto.timingSafeEqual(crypto.createHash('sha256').update(left).digest(), crypto.createHash('sha256').update(right).digest());

function publicDemoPath(pathname) { return pathname.startsWith('/demo/') || pathname.startsWith('/api/demos/'); }
async function publicDemo(demos, req, res, pathname, origin) {
  if (!publicDemoPath(pathname)) return false;
  if (pathname === '/api/demos/access') {
    const key = req.headers['x-demo-gate-key'];
    if (!demos?.config.enabled || typeof key !== 'string' || !equal(key, demos.config.gateKey)) {
      res.writeHead(403); res.end(); return true;
    }
    res.writeHead(demos.permitted(req.headers['x-demo-id'] || '') ? 204 : 403); res.end(); return true;
  }
  if (['/demo/assets/demo.js', '/demo/assets/demo.css'].includes(pathname)) {
    if (!['GET', 'HEAD'].includes(req.method)) { json(res, 405, { error: 'Method not allowed.' }); return true; }
    const filename = pathname.endsWith('.js') ? 'demo.js' : 'demo.css';
    res.writeHead(200, { 'Content-Type': filename.endsWith('.js') ? 'text/javascript; charset=utf-8' : 'text/css; charset=utf-8' });
    res.end(req.method === 'HEAD' ? undefined : fs.readFileSync(path.join(__dirname, 'demo-assets', filename))); return true;
  }
  const page = /^\/demo\/([A-Za-z0-9_-]+)\/?$/.exec(pathname);
  const api = /^\/api\/demos\/([A-Za-z0-9_-]+)(\/activate)?$/.exec(pathname);
  const token = page?.[1] || api?.[1];
  if (!token || !tokenPattern.test(token)) { json(res, 404, { error: 'Demo link not found.' }); return true; }
  if (!demos?.config.enabled) { json(res, 503, { error: 'This demo service is not available yet.' }); return true; }
  const row = demos.byToken(token);
  if (!row) { json(res, 404, { error: 'Demo link not found.' }); return true; }
  if (page) {
    if (!['GET', 'HEAD'].includes(req.method)) { json(res, 405, { error: 'Method not allowed.' }); return true; }
    res.writeHead(demos.status(row) === 'expired' ? 410 : 200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(req.method === 'HEAD' ? undefined : fs.readFileSync(path.join(__dirname, 'demo-assets/index.html'))); return true;
  }
  if (api[2]) {
    if (req.method !== 'POST') { json(res, 405, { error: 'Method not allowed.' }); return true; }
    await body(req, origin);
    const result = await demos.activate(token); json(res, result.code, result.demo || { error: result.error }); return true;
  }
  if (req.method !== 'GET') { json(res, 405, { error: 'Method not allowed.' }); return true; }
  json(res, 200, demos.serialize(row)); return true;
}
async function ownerDemo(demos, req, res, pathname, origin) {
  const list = new RegExp(`^/api/dashboard/proposals/(${uuid})/demos$`).exec(pathname);
  const revoke = /^\/api\/dashboard\/demos\/([a-f0-9]{32})\/revoke$/.exec(pathname);
  if (!list && !revoke) return false;
  if (!demos) { json(res, 503, { error: 'Demo provisioning is unavailable.' }); return true; }
  if (list && req.method === 'GET') { json(res, 200, demos.list(list[1])); return true; }
  if (req.method !== 'POST') { json(res, 405, { error: 'Method not allowed.' }); return true; }
  await body(req, origin);
  if (revoke) { const ok = idPattern.test(revoke[1]) && await demos.revoke(revoke[1]); json(res, ok ? 200 : 404, ok ? { ok } : { error: 'Demo not found.' }); return true; }
  try { json(res, 201, demos.create(list[1])); }
  catch (error) { json(res, 400, { error: error.message }); }
  return true;
}
module.exports = { publicDemoPath, publicDemo, ownerDemo };
