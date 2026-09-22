const http = require('node:http');
const path = require('node:path');
const sirv = require('sirv');
const fs = require('node:fs');

const envFile = process.env.BACKEND_ENV_FILE || '/home/citymody/tunca.site/shared/backend.env';
if (fs.existsSync(envFile)) process.loadEnvFile(envFile);
const { createBackend } = require('./backend');
const backend = createBackend(process.env);

const serve = sirv(path.join(__dirname, 'public'), {
  etag: true,
  maxAge: 0,
  dotfiles: false,
  single: false,
  setHeaders(res) {
    res.setHeader('X-Content-Type-Options', 'nosniff');
  },
});

const notFoundPages = Object.fromEntries(['en', 'uk', 'tr', 'uk-ru'].map(locale => {
  const file = path.join(__dirname, 'public/pardus', locale, '404.html');
  return [locale, fs.existsSync(file) ? fs.readFileSync(file) : Buffer.from('Page not found')];
}));
const default404File = path.join(__dirname, 'public/404.html');
const default404 = fs.existsSync(default404File) ? fs.readFileSync(default404File) : Buffer.from('Page not found');
const robotsFile = path.join(__dirname, 'public/robots.txt');
const dashboardSlug = (process.env.DASHBOARD_SLUG || 'dashboard').replace(/^\/+|\/+$/g, '');
const robots = fs.existsSync(robotsFile) ? fs.readFileSync(robotsFile, 'utf8').replace('Disallow: /dashboard', 'Disallow: /dashboard\nDisallow: /' + dashboardSlug) : '';
const server = http.createServer(async (req, res) => {
  if (req.url.split('?')[0] === '/robots.txt' && ['GET', 'HEAD'].includes(req.method) && robots) {
    res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-cache' });
    res.end(req.method === 'HEAD' ? undefined : robots); return;
  }
  try {
    if (await backend(req, res)) return;
  } catch {
    res.writeHead(500, { 'Content-Type': 'text/plain', 'Cache-Control': 'no-store' });
    res.end('The dashboard is temporarily unavailable.');
    return;
  }
  if (!['GET', 'HEAD'].includes(req.method)) {
    res.writeHead(405, { Allow: 'GET, HEAD' });
    res.end();
    return;
  }
  serve(req, res, () => {
    const locale = /^\/pardus\/(en|uk|tr|uk-ru)(?:\/|$)/.exec(req.url.split('?')[0])?.[1];
    res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8', 'X-Robots-Tag': 'noindex, follow', 'Cache-Control': 'no-store' });
    res.end(req.method === 'HEAD' ? undefined : locale ? notFoundPages[locale] : default404);
  });
});

server.listen(Number(process.env.PORT || 3000), process.env.HOSTNAME || '127.0.0.1');
process.on('SIGTERM', () => server.close(() => process.exit(0)));
