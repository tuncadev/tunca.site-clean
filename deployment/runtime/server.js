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

const server = http.createServer(async (req, res) => {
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
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end(req.method === 'HEAD' ? undefined : 'Not found');
  });
});

server.listen(Number(process.env.PORT || 3000), process.env.HOSTNAME || '127.0.0.1');
process.on('SIGTERM', () => server.close(() => process.exit(0)));
