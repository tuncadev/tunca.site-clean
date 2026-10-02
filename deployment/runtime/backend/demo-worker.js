const { spawn } = require('node:child_process');

function runWorker(config, action, row, credentials) {
  return new Promise((resolve, reject) => {
    const child = spawn('python3', [config.worker, action], {
      stdio: ['pipe', 'pipe', 'pipe'], detached: true,
      env: { PATH: process.env.PATH, HOME: process.env.HOME, LANG: 'C.UTF-8' },
    });
    let output = '', done = false;
    const stop = () => { try { process.kill(-child.pid, 'SIGKILL'); } catch {} };
    const timer = setTimeout(stop, 15 * 60 * 1000);
    const finish = error => { if (done) return; done = true; clearTimeout(timer); error ? reject(error) : resolve(JSON.parse(output.trim())); };
    child.stdout.on('data', chunk => { output += chunk; if (output.length > 65536) stop(); });
    // Worker diagnostics can contain database/tool output: never expose or persist them.
    child.stderr.resume();
    child.on('error', () => finish(new Error('Demo worker unavailable.')));
    child.stdin.on('error', () => {});
    child.on('close', code => {
      let result; try { result = JSON.parse(output.trim()); } catch {}
      const error = new Error('Demo operation failed.');
      if (/^(hosting-(load|create|user-password|user-delete|delete)-(rejected|unavailable)|(database-provisioning|source-copy|source-read|database-import|wordpress-config|wordpress-runtime|wordpress-prepare|url-rewrite|wordpress-finalize|worker)-failed)$/.test(result?.error || '')) error.code = result.error;
      finish(code === 0 && result?.ok === true ? null : error);
    });
    child.stdin.end(JSON.stringify({ id: row.id, root: config.root, source: config.source,
      origin: config.origin, dashboardSlug: config.dashboardSlug, phpBinary: config.phpBinary, expiresAt: row.expires_at,
      username: credentials.username, password: credentials.password, db: config.db, sourceDb: config.sourceDb }));
  });
}
module.exports = { runWorker };
