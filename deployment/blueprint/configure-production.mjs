import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const envFile = path.join(root, '.env');
process.loadEnvFile(envFile);
const env = process.env;
const required = (name) => {
  if (!env[name]) throw new Error(`Missing ${name}; production never falls back to local database settings.`);
  return env[name];
};
const frontend = required('BLUEPRINT_FONTEND_SLUG');
const dashboard = required('BLUEPRINT_DASHBOARD_URL');
for (const value of [frontend, dashboard]) {
  if (!/^[a-z][a-z0-9-]{0,62}$/.test(value)) throw new Error('Invalid blueprint slug.');
}
if (['wp-admin', 'wp-content', 'wp-includes', 'wp-json'].includes(dashboard)) throw new Error('Reserved dashboard slug.');
// Production credentials deliberately have an independent namespace.
const database = Object.fromEntries(['HOST', 'NAME', 'USER', 'PASSWORD'].map(key => [key, required(`BLUEPRINT_DB_PROD_${key}`)]));
for (const name of ['BLUEPRINT_ADMIN_USER', 'BLUEPRINT_ADMIN_EMAIL', 'BLUEPRINT_HTTP_USER', 'BLUEPRINT_HTTP_PASSWORD']) required(name);
const output = path.join(root, 'var/blueprint/production/payload');
if (fs.existsSync(output)) throw new Error('Production payload already exists; preserve it and review before regenerating salts/configuration.');
if (!env.BLUEPRINT_PROD_ADMIN_PASSWORD) {
  env.BLUEPRINT_PROD_ADMIN_PASSWORD = crypto.randomBytes(24).toString('hex');
  let source = fs.readFileSync(envFile, 'utf8');
  const line = `BLUEPRINT_PROD_ADMIN_PASSWORD=${env.BLUEPRINT_PROD_ADMIN_PASSWORD}`;
  source = /^BLUEPRINT_PROD_ADMIN_PASSWORD=.*$/m.test(source)
    ? source.replace(/^BLUEPRINT_PROD_ADMIN_PASSWORD=.*$/m, line)
    : `${source.trimEnd()}\n${line}\n`;
  fs.writeFileSync(envFile, source, { mode: 0o600 });
}
fs.mkdirSync(output, { recursive: true, mode: 0o700 });
const write = (name, value) => fs.writeFileSync(path.join(output, name), value, { mode: 0o600 });
const php = value => `'${String(value).replaceAll('\\', '\\\\').replaceAll("'", "\\'")}'`;
const host = `${frontend}.tunca.site`;
const privateRoot = '/home/citymody/tunca.site/shared/blueprint';
const constants = {
  DB_HOST: database.HOST, DB_NAME: database.NAME, DB_USER: database.USER, DB_PASSWORD: database.PASSWORD,
  DB_CHARSET: 'utf8mb4', DB_COLLATE: '', WP_HOME: `https://${host}`, WP_SITEURL: `https://${host}`,
  BLUEPRINT_DASHBOARD_SLUG: dashboard, ADMIN_COOKIE_PATH: `/${dashboard}/`,
  WP_ENVIRONMENT_TYPE: 'production', FS_METHOD: 'direct',
};
for (const name of ['AUTH_KEY', 'SECURE_AUTH_KEY', 'LOGGED_IN_KEY', 'NONCE_KEY', 'AUTH_SALT', 'SECURE_AUTH_SALT', 'LOGGED_IN_SALT', 'NONCE_SALT']) constants[name] = crypto.randomBytes(48).toString('hex');
write('wp-config.php', `<?php\n${Object.entries(constants).map(([key, value]) => `define(${php(key)}, ${php(value)});`).join('\n')}
define('WP_DEBUG', false);
define('WP_DEBUG_DISPLAY', false);
define('AUTOMATIC_UPDATER_DISABLED', true);
define('WP_AUTO_UPDATE_CORE', false);
define('DISALLOW_FILE_EDIT', true);
$table_prefix = 'wp_';
if (!defined('ABSPATH')) define('ABSPATH', __DIR__ . '/');
require_once ABSPATH . 'wp-settings.php';
`);
const hash = spawnSync('openssl', ['passwd', '-6', '-stdin'], { input: env.BLUEPRINT_HTTP_PASSWORD + '\n', encoding: 'utf8' });
if (hash.status !== 0) throw new Error('HTTP password hashing failed.');
write('htpasswd', `${env.BLUEPRINT_HTTP_USER}:${hash.stdout.trim()}\n`);
write('.htaccess', `# Private blueprint: all extensions must reach Apache (hosting static_files must be empty).
AuthType Basic
AuthName "Private WordPress blueprint"
AuthUserFile "${privateRoot}/htpasswd"
Require valid-user
Options -Indexes -MultiViews
DirectoryIndex index.php
<IfModule mod_headers.c>
    Header always set X-Robots-Tag "noindex, nofollow, noarchive"
</IfModule>
<FilesMatch "^(wp-config\\.php|xmlrpc\\.php|\\..*)$">
    Require all denied
</FilesMatch>
RewriteEngine On
RewriteCond %{THE_REQUEST} \\s/+wp-admin(?:[/\\s?]) [NC]
RewriteRule ^wp-admin(?:/(.*))?$ /${dashboard}/$1 [R=307,L]
RewriteCond %{THE_REQUEST} \\s/+wp-login\\.php(?:[\\s?]) [NC]
RewriteRule ^wp-login\\.php$ /${dashboard}/login [R=307,L]
RewriteRule ^${dashboard}$ /${dashboard}/ [R=308,L]
RewriteRule ^${dashboard}/login$ wp-login.php [END]
RewriteRule ^${dashboard}/$ wp-admin/index.php [END]
RewriteRule ^${dashboard}/(.*)$ wp-admin/$1 [END]
RewriteRule ^wp-content/uploads/.*\\.php$ - [F,L,NC]
RewriteRule ^index\\.php$ - [L]
RewriteCond %{REQUEST_FILENAME} !-f
RewriteCond %{REQUEST_FILENAME} !-d
RewriteRule . /index.php [L]
`);
fs.copyFileSync(path.join(root, 'deployment/blueprint/blueprint-routing.php'), path.join(output, 'blueprint-routing.php'));
write('install.json', JSON.stringify({ url: `https://${host}`, admin_user: env.BLUEPRINT_ADMIN_USER, admin_password: env.BLUEPRINT_PROD_ADMIN_PASSWORD, admin_email: env.BLUEPRINT_ADMIN_EMAIL }));
console.log('Prepared private production payload with independent database credentials, admin password and salts.');
