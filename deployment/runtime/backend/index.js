const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { Store } = require('./store');
const { Upwork } = require('./upwork');
const { Monitor } = require('./monitor');
const { Analytics } = require('./analytics');
const { Enquiries } = require('./enquiries');
const { Proposals, isProposalPage } = require('./proposals');
const { Demos } = require('./demos');
const { publicDemoPath, publicDemo, ownerDemo } = require('./demo-http');
const { json, headers, authorized, body, callbackPage } = require('./http');

function createBackend(env) {
  const slug = (env.DASHBOARD_SLUG ?? 'dashboard').replace(/^\/+|\/+$/g, '');
  if (!/^[a-zA-Z0-9][a-zA-Z0-9_-]*$/.test(slug) || ['api', 'simple', 'pardus'].includes(slug.toLowerCase())) {
    throw new Error('DASHBOARD_SLUG must be a single URL segment outside reserved application routes.');
  }
  const dashboardPath = '/' + slug;
  env = { ...env, DASHBOARD_PATH: dashboardPath,
    DASHBOARD_ADMIN_USER: env.DASHBOARD_ADMIN_USER ?? env.DASHBOARD_USERNAME ?? 'ozgur',
    DASHBOARD_ADMIN_PASS: env.DASHBOARD_ADMIN_PASS ?? env.DASHBOARD_PASSWORD };
  const origin = env.SITE_ORIGIN || 'https://www.tunca.site';
  env.SITE_ORIGIN = origin;
  env.UPWORK_REDIRECT_URI ||= origin + '/api/upwork/callback';
  let store, upwork, monitor, analytics, enquiries, proposals, demos;
  if (env.DASHBOARD_ADMIN_USER && !/[:\r\n]/.test(env.DASHBOARD_ADMIN_USER) && env.DASHBOARD_ADMIN_PASS && /^[a-f0-9]{64}$/i.test(env.BACKEND_ENCRYPTION_KEY || '')) {
    store = new Store(env.BACKEND_DATA_DIR || '/home/citymody/tunca.site/shared/backend', env.BACKEND_ENCRYPTION_KEY);
    proposals = new Proposals(store);
    demos = new Demos(store, env);
    analytics = new Analytics(store, env);
    enquiries = new Enquiries(store, env, req => analytics.clientIP(req));
    upwork = new Upwork(store, env);
    monitor = new Monitor(store, upwork, env);
    monitor.start();
  }
  const draftsPath = path.join(__dirname, '../case-drafts.json');
  const cases = fs.existsSync(draftsPath) ? JSON.parse(fs.readFileSync(draftsPath, 'utf8')) : [];
  const assets = { [dashboardPath]: ['index.html', 'text/html'], [dashboardPath + '/']: ['index.html', 'text/html'],
    [dashboardPath + '/dashboard.js']: ['dashboard.js', 'text/javascript'],
    [dashboardPath + '/proposals.js']: ['proposals.js', 'text/javascript'],
    [dashboardPath + '/proposals.css']: ['proposals.css', 'text/css'],
    [dashboardPath + '/analytics']: ['index.html', 'text/html'],
    [dashboardPath + '/analytics-explorer.js']: ['analytics-explorer.js', 'text/javascript'],
    [dashboardPath + '/analytics.js']: ['analytics.js', 'text/javascript'],
    [dashboardPath + '/workspace.js']: ['workspace.js', 'text/javascript'],
    [dashboardPath + '/enquiry-fields.js']: ['enquiry-fields.js', 'text/javascript'],
    [dashboardPath + '/enquiries.js']: ['enquiries.js', 'text/javascript'],
    [dashboardPath + '/dashboard.css']: ['dashboard.css', 'text/css'] };

  return async function handle(req, res) {
    const url = new URL(req.url, origin);
    const pathname = url.pathname;
    if (!(publicDemoPath(pathname) || isProposalPage(pathname) || pathname === dashboardPath || pathname.startsWith(dashboardPath + '/') ||
      pathname === '/api/enquiries' || pathname.startsWith('/api/analytics/') || pathname.startsWith('/api/dashboard/') || pathname.startsWith('/api/upwork/'))) return false;
    headers(res);
    try {
      if (await publicDemo(demos, req, res, pathname, origin)) return true;
      if (pathname === '/api/enquiries') {
        if (!enquiries) json(res, 503, { code: 'unavailable' });
        else await enquiries.receive(req, res);
        return true;
      }
      if (pathname.startsWith('/api/analytics/')) {
        if (!analytics) json(res, 503, { enabled: false });
        else await analytics.publicRequest(req, res, pathname);
        return true;
      }
      if (req.method === 'GET' && (pathname === dashboardPath || pathname.startsWith(dashboardPath + '/')) &&
        req.headers.host === 'tunca.site' && origin === 'https://www.tunca.site') {
        res.writeHead(302, { Location: origin + pathname }); res.end(); return true;
      }
      if (pathname === '/api/upwork/callback') {
        if (req.method === 'HEAD') { res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); res.end(); return true; }
        if (req.method !== 'GET') { json(res, 405, { error: 'Use GET for the callback.' }); return true; }
        if (!url.search) {
          callbackPage(res, 200, 'This is the OAuth callback for Ozgur Murat Tunca’s personal Upwork integration. Start account authorization from the private dashboard once your API key is approved.', dashboardPath);
          return true;
        }
        if (!upwork?.configured) {
          callbackPage(res, 400, 'Upwork credentials have not been configured yet. No authorization code has been stored.', dashboardPath); return true;
        }
        const cookieState = (req.headers.cookie || '').split(';').map(item => item.trim())
          .find(item => item.startsWith('__Host-upwork-state='))?.slice('__Host-upwork-state='.length);
        try {
          await upwork.complete(url.searchParams, cookieState);
          res.writeHead(303, { Location: dashboardPath, 'Set-Cookie': '__Host-upwork-state=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0' }); res.end();
        } catch {
          callbackPage(res, 400, 'The Upwork connection could not be completed. Start again from the dashboard and check the approved credentials and callback URL.', dashboardPath);
        }
        return true;
      }
      if (!store) { json(res, 503, { error: 'The private dashboard is awaiting server credential configuration.' }); return true; }
      if (!authorized(req, env)) {
        res.setHeader('WWW-Authenticate', 'Basic realm="Tunca owner dashboard", charset="UTF-8"');
        json(res, 401, { error: 'Owner sign-in required.' }); return true;
      }
      if (req.method === 'GET' && (assets[pathname] || isProposalPage(pathname))) {
        const [filename, type] = isProposalPage(pathname) ? ['index.html', 'text/html'] : assets[pathname];
        res.writeHead(200, { 'Content-Type': type + '; charset=utf-8' });
        const content = fs.readFileSync(path.join(__dirname, '../dashboard', filename), 'utf8');
        res.end(filename === 'index.html' ? content.replaceAll('__DASHBOARD_PATH__', dashboardPath) : content); return true;
      }
      if (await ownerDemo(demos, req, res, pathname, origin)) return true;
      if (await proposals.handle(req, res, pathname, origin)) return true;
      if (pathname === '/api/dashboard/enquiries' && req.method === 'GET') {
        json(res, 200, enquiries.list(url.searchParams)); return true;
      }
      if (pathname === '/api/dashboard/analytics/details' && req.method === 'GET') {
        json(res, 200, analytics.details(url.searchParams)); return true;
      }
      if (pathname === '/api/dashboard/analytics' && req.method === 'GET') {
        json(res, 200, analytics.report(req, url.searchParams.get('days'))); return true;
      }
      if (pathname === '/api/dashboard/state' && req.method === 'GET') {
        json(res, 200, { upwork: { configured: upwork.configured, connected: upwork.connected,
          callback: env.UPWORK_REDIRECT_URI }, email: { recipient: env.ALERT_EMAIL, configured: !!monitor.mailer },
          searches: store.db.prepare('SELECT * FROM searches ORDER BY label').all(),
          jobs: store.db.prepare('SELECT * FROM jobs ORDER BY found_at DESC LIMIT 100').all(),
          notifications: store.db.prepare('SELECT * FROM notifications ORDER BY created_at DESC LIMIT 100').all(),
          cases: cases.map(item => ({ ...item, draft: store.get('draft.' + item.slug) || item.draft })), running: monitor.running });
        return true;
      }
      if (!['POST', 'PUT', 'DELETE'].includes(req.method)) { json(res, 404, { error: 'Not found.' }); return true; }
      const data = await body(req, origin);
      if (pathname === '/api/dashboard/enquiries' && req.method === 'PUT') {
        enquiries.update(data); json(res, 200, { ok: true }); return true;
      }
      if (pathname === '/api/dashboard/analytics/exclusions' && ['POST', 'DELETE'].includes(req.method)) {
        analytics.updateRules(req.method, data); json(res, 200, { ok: true }); return true;
      }
      if (pathname === '/api/upwork/connect' && req.method === 'POST') {
        const connection = upwork.begin();
        res.setHeader('Set-Cookie', '__Host-upwork-state=' + connection.state + '; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=600');
        json(res, 200, { url: connection.url }); return true;
      }
      if (pathname === '/api/upwork/disconnect' && req.method === 'POST') {
        if (monitor.running || upwork.refreshing) { json(res, 409, { error: 'Wait for the current check to finish.' }); return true; }
        store.remove('upwork.tokens'); store.remove('upwork.pending');
        store.db.prepare('UPDATE searches SET enabled=0').run();
        store.notify('Upwork disconnected', 'Local tokens were removed and saved searches paused. Revoke the application in Upwork settings if needed.');
        json(res, 200, { ok: true }); return true;
      }
      if (pathname === '/api/dashboard/searches' && req.method === 'POST') {
        if (store.db.prepare('SELECT COUNT(*) AS count FROM searches').get().count >= 20) throw new Error('You can save up to 20 searches.');
        const label = typeof data.label === 'string' ? data.label.trim() : '';
        const expression = typeof data.expression === 'string' ? data.expression.trim() : '';
        const interval = Number(data.interval || 60);
        if (!label || label.length > 80 || !expression || expression.length > 500 || !Number.isInteger(interval) || interval < 30 || interval > 1440) {
          throw new Error('Enter a label, search expression, and an interval from 30 to 1440 minutes.');
        }
        store.db.prepare('INSERT INTO searches (id,label,expression,interval_minutes) VALUES (?,?,?,?)')
          .run(crypto.randomUUID(), label, expression, interval);
        json(res, 201, { ok: true }); return true;
      }
      if (pathname === '/api/dashboard/searches' && ['PUT', 'DELETE'].includes(req.method)) {
        if (monitor.running) { json(res, 409, { error: 'Wait for the current check to finish.' }); return true; }
        if (typeof data.id !== 'string') throw new Error('Select a saved search.');
        if (req.method === 'DELETE') store.db.prepare('DELETE FROM searches WHERE id=?').run(data.id);
        else {
          if (typeof data.enabled !== 'boolean') throw new Error('Choose enabled or paused.');
          store.db.prepare('UPDATE searches SET enabled=? WHERE id=?').run(data.enabled ? 1 : 0, data.id);
        }
        json(res, 200, { ok: true }); return true;
      }
      if (pathname === '/api/dashboard/check' && req.method === 'POST') {
        if (!upwork.configured || !upwork.connected) throw new Error('Connect your approved Upwork application first.');
        if (monitor.running) { json(res, 409, { error: 'A check is already running.' }); return true; }
        // Manual checks obey the same interval/backoff as scheduled checks.
        await monitor.tick(); json(res, 200, { ok: true }); return true;
      }
      if (pathname === '/api/dashboard/notifications/read' && req.method === 'POST') {
        store.db.prepare('UPDATE notifications SET read_at=? WHERE read_at IS NULL').run(Date.now());
        json(res, 200, { ok: true }); return true;
      }
      if (pathname === '/api/dashboard/drafts' && req.method === 'PUT') {
        if (!cases.some(item => item.slug === data.slug) || typeof data.text !== 'string' || data.text.length > 8000) throw new Error('Choose a case and enter a draft of at most 8000 characters.');
        store.set('draft.' + data.slug, data.text); json(res, 200, { ok: true }); return true;
      }
      json(res, 404, { error: 'Not found.' });
    } catch (error) {
      const safe = error instanceof SyntaxError ? 'Invalid JSON request.' :
        /^(Enter |You can |Select |Choose |A same-origin |Request is |Invalid request|Connect your |Add the approved )/.test(error.message)
          ? error.message : 'The request could not be completed. Check your connection settings and try again.';
      json(res, 400, { error: safe });
    }
    return true;
  };
}

module.exports = { createBackend };
