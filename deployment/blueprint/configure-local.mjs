import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const envFile = path.join(root, '.env');
process.loadEnvFile(envFile);
const env = process.env;
const slug = (key) => {
  const value = env[key];
  if (!value || !/^[a-z][a-z0-9-]{0,62}$/.test(value)) throw new Error(`${key} must be a single lowercase slug.`);
  return value;
};
const frontend = slug('BLUEPRINT_FONTEND_SLUG');
const dashboard = slug('BLUEPRINT_DASHBOARD_URL');
if (['wp-admin', 'wp-content', 'wp-includes', 'wp-json'].includes(dashboard)) throw new Error('Reserved dashboard slug.');
const host = `${frontend}.tunca.local`;
const state = path.join(root, 'var/blueprint');
const site = path.join(state, 'wordpress');
if (!fs.existsSync(path.join(site, 'wp-load.php'))) throw new Error('Download clean WordPress core into var/blueprint/wordpress first.');
if (!fs.existsSync('/run/php/php8.5-fpm.sock')) throw new Error('Expected local PHP-FPM socket is unavailable.');
const defaults = {
  BLUEPRINT_DB_NAME: 'tunca_blueprint', BLUEPRINT_DB_USER: 'tunca_blueprint',
  BLUEPRINT_DB_PASSWORD: crypto.randomBytes(32).toString('hex'),
  BLUEPRINT_DB_HOST: '127.0.0.1', BLUEPRINT_DB_PORT: '3306',
  BLUEPRINT_ADMIN_USER: env.DASHBOARD_ADMIN_USER || 'blueprint-owner',
  BLUEPRINT_ADMIN_PASSWORD: crypto.randomBytes(24).toString('hex'),
  BLUEPRINT_ADMIN_EMAIL: env.ALERT_EMAIL || 'dev@tunca.site',
  BLUEPRINT_HTTP_USER: env.DASHBOARD_ADMIN_USER || 'blueprint-owner',
  BLUEPRINT_HTTP_PASSWORD: env.DASHBOARD_ADMIN_PASS || crypto.randomBytes(24).toString('hex'),
};
let source = fs.readFileSync(envFile, 'utf8');
for (const [key, value] of Object.entries(defaults)) {
  if (env[key]) continue;
  const assignment = `${key}=${JSON.stringify(value)}`;
  const pattern = new RegExp(`^${key}=.*$`, 'm');
  source = pattern.test(source) ? source.replace(pattern, () => assignment) : `${source.trimEnd()}\n${assignment}\n`;
  env[key] = value;
}
for (const key of ['BLUEPRINT_DB_NAME', 'BLUEPRINT_DB_USER']) {
  if (!/^[a-zA-Z0-9_]{1,32}$/.test(env[key])) throw new Error(`Invalid ${key}`);
}
if (!/^[a-zA-Z0-9_-]+$/.test(env.BLUEPRINT_HTTP_USER)) throw new Error('Invalid HTTP username.');
fs.writeFileSync(envFile, source, { mode: 0o600 });
fs.chmodSync(envFile, 0o600);
const write = (name, contents, mode = 0o644) => fs.writeFileSync(path.join(state, name), contents, { mode });
const php = (value) => `'${String(value).replaceAll('\\', '\\\\').replaceAll("'", "\\'")}'`;
const configPath = path.join(site, 'wp-config.php');
if (!fs.existsSync(configPath)) {
  const constants = {
    DB_NAME: env.BLUEPRINT_DB_NAME, DB_USER: env.BLUEPRINT_DB_USER,
    DB_PASSWORD: env.BLUEPRINT_DB_PASSWORD, DB_HOST: `${env.BLUEPRINT_DB_HOST}:${env.BLUEPRINT_DB_PORT}`,
    DB_CHARSET: 'utf8mb4', DB_COLLATE: '', WP_HOME: `https://${host}`, WP_SITEURL: `https://${host}`,
    BLUEPRINT_DASHBOARD_SLUG: dashboard, ADMIN_COOKIE_PATH: `/${dashboard}/`,
    WP_ENVIRONMENT_TYPE: 'development', FS_METHOD: 'direct',
  };
  for (const name of ['AUTH_KEY', 'SECURE_AUTH_KEY', 'LOGGED_IN_KEY', 'NONCE_KEY', 'AUTH_SALT', 'SECURE_AUTH_SALT', 'LOGGED_IN_SALT', 'NONCE_SALT']) {
    constants[name] = crypto.randomBytes(48).toString('hex');
  }
  fs.writeFileSync(configPath, `<?php\n${Object.entries(constants).map(([key, value]) => `define(${php(key)}, ${php(value)});`).join('\n')}
define('WP_DEBUG', true);
define('WP_DEBUG_DISPLAY', false);
define('WP_DEBUG_LOG', ${php(path.join(state, 'debug.log'))});
define('SCRIPT_DEBUG', true);
define('AUTOMATIC_UPDATER_DISABLED', true);
define('WP_AUTO_UPDATE_CORE', false);
define('DISALLOW_FILE_EDIT', true);
$table_prefix = 'wp_';
if (!defined('ABSPATH')) define('ABSPATH', __DIR__ . '/');
require_once ABSPATH . 'wp-settings.php';
`, { mode: 0o640 });
} else {
  // Reconfiguration cannot silently leave WordPress and nginx using different routes.
  const config = fs.readFileSync(configPath, 'utf8');
  if (!config.includes(`define('WP_HOME', '${`https://${host}`}');`) || !config.includes(`define('BLUEPRINT_DASHBOARD_SLUG', '${dashboard}');`)) {
    throw new Error('Existing wp-config.php has different routes; explicitly migrate its constants and cookies first.');
  }
}
fs.mkdirSync(path.join(site, 'wp-content/mu-plugins'), { recursive: true });
fs.copyFileSync(path.join(root, 'deployment/blueprint/blueprint-routing.php'), path.join(site, 'wp-content/mu-plugins/blueprint-routing.php'));
const hash = spawnSync('openssl', ['passwd', '-6', '-stdin'], { input: env.BLUEPRINT_HTTP_PASSWORD + '\n', encoding: 'utf8' });
if (hash.status !== 0) throw new Error('HTTP password hashing failed.');
write('htpasswd', `${env.BLUEPRINT_HTTP_USER}:${hash.stdout.trim()}\n`, 0o640);
const tls = `/home/strangedenial/Hosting/Certificates/${host}`;
write('nginx.conf', `# Generated from the portfolio .env; never edit the installed copy.
server {
    listen 80;
    listen [::]:80;
    server_name ${host};
    return 301 https://${host}$request_uri;
}
server {
    listen 443 ssl;
    listen [::]:443 ssl;
    http2 on;
    server_name ${host};
    root ${site};
    index index.php;
    ssl_certificate ${tls}/${host}.pem;
    ssl_certificate_key ${tls}/${host}-key.pem;
    auth_basic "Private WordPress blueprint";
    auth_basic_user_file ${state}/htpasswd;
    client_max_body_size 64m;
    add_header X-Robots-Tag "noindex, nofollow, noarchive" always;
    access_log /var/log/nginx/${host}.access.log;
    error_log /var/log/nginx/${host}.error.log;

    # Preserve POST methods and query strings on legacy entry points.
    if ($request_uri ~ "^/wp-admin(?:/([^?]*))?(\\?.*)?$") { return 307 /${dashboard}/$1$2; }
    if ($request_uri ~ "^/wp-login\\.php(\\?.*)?$") { return 307 /${dashboard}/login$1; }
    location = /${dashboard} { return 308 /${dashboard}/$is_args$args; }
    rewrite ^/${dashboard}/login$ /wp-login.php last;
    rewrite ^/${dashboard}/(.*)$ /wp-admin/$1 last;

    location / { try_files $uri $uri/ /index.php?$args; }
    location = /wp-config.php { deny all; }
    location = /xmlrpc.php { deny all; }
    location ~ /\\. { deny all; }
    location ~* ^/wp-content/uploads/.*\\.php$ { deny all; }
    location ~ \\.php$ {
        include snippets/fastcgi-php.conf;
        fastcgi_pass unix:/run/php/php8.5-fpm.sock;
        fastcgi_param SCRIPT_FILENAME $document_root$fastcgi_script_name;
        include fastcgi_params;
    }
}
`);
write('hosts', `127.0.0.1 ${host}\n::1 ${host}\n`);
console.log(`Configuration prepared for https://${host}/ and /${dashboard}/. Credentials remain in .env.`);
