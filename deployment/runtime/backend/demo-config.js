const path = require('node:path');

function configuration(env) {
  const enabled = env.DEMOS_ENABLED === 'true';
  if (!enabled) return { enabled: false, reason: 'Demo provisioning is not enabled in this environment.' };
  const required = ['DEMO_ORIGIN', 'DEMO_ROOT', 'DEMO_BLUEPRINT_ROOT', 'DEMO_WORKER', 'DEMO_GATE_KEY',
    'DEMO_DB_HOST', 'DEMO_SOURCE_DB_HOST',
    'DEMO_SOURCE_DB_NAME', 'DEMO_SOURCE_DB_USER', 'DEMO_SOURCE_DB_PASSWORD'];
  const provider = env.DEMO_DB_PROVIDER || 'mysql';
  if (provider === 'hosting') required.push('DEMO_HOSTING_TOKEN', 'DEMO_HOSTING_ACCOUNT_ID');
  else required.push('DEMO_DB_ADMIN_USER', 'DEMO_DB_ADMIN_PASSWORD');
  if (required.some(key => !env[key])) return { enabled: false, reason: 'Complete the demo environment configuration before creating links.' };
  try {
    if (!['mysql', 'hosting'].includes(provider)) throw Error();
    if (provider === 'hosting' && (!/^[0-9]+$/.test(env.DEMO_HOSTING_ACCOUNT_ID) || env.DEMO_DB_PREFIX !== 'citymody_td')) throw Error();
    const url = new URL(env.DEMO_ORIGIN);
    if (url.protocol !== 'https:' || url.pathname !== '/' || url.search || url.hash || url.username || url.password) throw Error();
    if (!/^[a-f0-9]{64}$/.test(env.DEMO_GATE_KEY)) throw Error();
    const root = path.resolve(env.DEMO_ROOT), source = path.resolve(env.DEMO_BLUEPRINT_ROOT);
    if (!path.isAbsolute(env.DEMO_ROOT) || !path.isAbsolute(env.DEMO_BLUEPRINT_ROOT) ||
      root === source || root.startsWith(source + path.sep) || source.startsWith(root + path.sep) || root === '/') throw Error();
    const dashboardSlug = env.DEMO_DASHBOARD_SLUG || 'mangojuice';
    if (!/^[a-z][a-z0-9-]{0,40}$/.test(dashboardSlug) || /^(wp-admin|wp-content|wp-includes|wp-json)$/.test(dashboardSlug)) throw Error();
    const prefix = env.DEMO_DB_PREFIX || 'tunca_demo_';
    if (!/^[a-z][a-z0-9_]{0,11}$/.test(prefix)) throw Error();
    const maxLive = Number(env.DEMO_MAX_LIVE || 5);
    if (!Number.isInteger(maxLive) || maxLive < 1 || maxLive > 25) throw Error();
    const userHost = env.DEMO_DB_USER_HOST || 'localhost';
    if (!/^[a-zA-Z0-9_.:%-]+$/.test(userHost)) throw Error();
    const port = Number(env.DEMO_DB_PORT || 3306), sourcePort = Number(env.DEMO_SOURCE_DB_PORT || 3306);
    if (![port, sourcePort].every(value => Number.isInteger(value) && value > 0 && value <= 65535)) throw Error();
    const phpBinary = env.DEMO_PHP_BINARY || (provider === 'hosting' ? '/usr/local/php84/bin/php' : 'php');
    if (phpBinary !== 'php' && !path.isAbsolute(phpBinary)) throw Error();
    return { enabled: true, origin: url.origin, root, source, worker: path.resolve(env.DEMO_WORKER),
      gateKey: env.DEMO_GATE_KEY, dashboardSlug, maxLive, phpBinary,
      db: { provider, hostingToken: provider === 'hosting' ? env.DEMO_HOSTING_TOKEN : '',
        accountId: env.DEMO_HOSTING_ACCOUNT_ID || '', host: env.DEMO_DB_HOST, port, userHost, adminUser: env.DEMO_DB_ADMIN_USER,
        adminPassword: env.DEMO_DB_ADMIN_PASSWORD, prefix },
      sourceDb: { host: env.DEMO_SOURCE_DB_HOST, port: sourcePort,
        name: env.DEMO_SOURCE_DB_NAME, user: env.DEMO_SOURCE_DB_USER, password: env.DEMO_SOURCE_DB_PASSWORD } };
  } catch { return { enabled: false, reason: 'The demo environment configuration is invalid.' }; }
}
module.exports = { configuration };
