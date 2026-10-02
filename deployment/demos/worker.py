#!/usr/bin/env python3
"""Provision one same-environment WordPress demo using a private JSON request."""
import json
import os
import re
import secrets
import signal
import shutil
import subprocess
import sys
import tempfile
import time
import math
from hosting_database import HostingDatabase
from pathlib import Path
from urllib.parse import urlsplit

HERE = Path(__file__).resolve().parent
ID = re.compile(r'^[a-f0-9]{32}$')
IDENT = re.compile(r'^[a-z][a-z0-9_]{0,15}$')
SKIP = {'node_modules', '.git', '.svn', '.env', '.htaccess', 'wp-config.php', '.user.ini', 'php.ini', 'auth.json', 'wp-cli.yml', 'wp-cli.local.yml', 'debug.log', 'object-cache.php', 'advanced-cache.php', 'db.php', 'sunrise.php', 'maintenance.php', 'fatal-error-handler.php'}
SAFE_UPLOAD = {'.jpg', '.jpeg', '.png', '.gif', '.webp', '.avif', '.ico', '.pdf', '.mp4', '.webm', '.mp3', '.ogg', '.wav', '.txt'}


def run(args, **kwargs):
    return subprocess.run(args, check=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE, **kwargs).stdout


def literal(value):
    return "'" + str(value).replace('\\', '\\\\').replace("'", "\\'") + "'"


def private(path, content):
    fd = os.open(str(path), os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
    with os.fdopen(fd, 'w') as out:
        out.write(content)


def defaults(path, data, admin=False):
    def quote(value):
        return '"' + str(value).replace('\\', '\\\\').replace('"', '\\"').replace('\n', '\\n').replace('\r', '\\r') + '"'
    private(path, '[client]\n' + '\n'.join(k + '=' + quote(v) for k, v in {
        'host': data['host'], 'port': int(data['port']),
        'user': data['adminUser'] if admin else data['user'],
        'password': data['adminPassword'] if admin else data['password'],
        'default-character-set': 'utf8mb4',
    }.items()) + '\n')


def sql(conf, query, database=None):
    args = ['mysql', '--defaults-extra-file=' + str(conf), '--batch', '--skip-column-names']
    if database:
        args += ['--database=' + database]
    return run(args, input=query.encode()).decode().strip()


def copy_source(source, target):
    for base, dirs, files in os.walk(source, followlinks=False):
        rel = Path(base).relative_to(source)
        dirs[:] = [d for d in dirs if d not in SKIP and not d.startswith('.') and not (Path(base) / d).is_symlink() and d not in {'cache', 'upgrade', 'backups', 'ai1wm-backups', 'updraft'}]
        dest = target / rel
        dest.mkdir(parents=True, exist_ok=True, mode=0o755)
        for name in files:
            src = Path(base) / name
            if name in SKIP or name.startswith('.') or src.is_symlink() or not src.is_file():
                continue
            if name == 'blueprint-routing.php' or src.suffix.lower() in {'.sql', '.bak', '.log', '.zip', '.gz'}:
                continue
            if 'uploads' in rel.parts and src.suffix.lower() not in SAFE_UPLOAD:
                continue
            shutil.copyfile(src, dest / name)
            os.chmod(dest / name, 0o644)


def rebase_theme_assets(public, instance_id):
    """Scope compiled theme URLs, including Webpack lazy chunks, to the clone."""
    if not ID.fullmatch(instance_id):
        raise ValueError('Invalid asset instance')
    # Only root-relative URL literals: preserve external URLs and existing prefixes.
    pattern = re.compile(r"([\"'`(]\s*)(/wp-(?:content|includes)/)")
    for dist in (public / 'wp-content/themes').glob('*/dist'):
        for asset in dist.rglob('*'):
            if asset.is_symlink() or not asset.is_file() or asset.suffix not in {'.js', '.css'}:
                continue
            original = asset.read_text(encoding='utf-8')
            updated = pattern.sub(lambda match: match[1] + '/' + instance_id + match[2], original)
            if updated != original:
                asset.write_text(updated, encoding='utf-8')


def validate(data):
    if not ID.fullmatch(data['id']):
        raise ValueError('Invalid ID')
    root = Path(data['root'])
    if not root.is_absolute() or root.is_symlink() or root.resolve() != root:
        raise ValueError('Invalid root')
    source = Path(data['source'])
    if not source.is_absolute() or source.is_symlink() or source.resolve() != source or (sys.argv[1] == 'create' and not (source / 'wp-load.php').is_file()):
        raise ValueError('Invalid source')
    if root == source or source in root.parents or root in source.parents:
        raise ValueError('Source and instances must be separate')
    prefix = data['db']['prefix']
    if not IDENT.fullmatch(prefix):
        raise ValueError('Invalid prefix')
    instance = root / data['id']
    if instance.is_symlink():
        raise ValueError('Invalid instance')
    return root, source, instance, prefix + data['id'][:16]


def destroy(data, instance, name, admin):
    # Without our marker there is no authority to delete a database/account.
    if not instance.exists():
        return
    marker = instance / '.demo-id'
    if marker.is_symlink() or not marker.is_file() or marker.read_text().strip() != data['id']:
        raise ValueError('Missing ownership marker')
    if data['db'].get('provider') == 'hosting':
        HostingDatabase(data['db']).destroy(instance, name)
    else:
        sql(admin, 'DROP DATABASE IF EXISTS `' + name + '`; DROP USER IF EXISTS ' + literal(name) + '@' + literal(data['db'].get('userHost', 'localhost')) + ';')
    shutil.rmtree(instance)


def create(data, source, instance, name, admin, temp):
    origin = urlsplit(data['origin'])
    if origin.scheme != 'https' or not origin.netloc or origin.path not in ('', '/') or origin.query or origin.fragment or origin.username:
        raise ValueError('Invalid origin')
    if not re.fullmatch(r'[a-zA-Z0-9_-]+', data['dashboardSlug']):
        raise ValueError('Invalid dashboard slug')
    if instance.exists():
        raise ValueError('Instance already exists')
    # Do not overwrite an unrelated database/account, even if its derived name matches.
    provider = HostingDatabase(data['db']) if data['db'].get('provider') == 'hosting' else None
    if provider:
        provider.assert_available(name)
    if not provider and sql(admin, 'SELECT SCHEMA_NAME FROM INFORMATION_SCHEMA.SCHEMATA WHERE SCHEMA_NAME=' + literal(name)):
        raise ValueError('Database already exists')
    if not provider and sql(admin, 'SELECT User FROM mysql.user WHERE User=' + literal(name)):
        raise ValueError('Account already exists')
    instance.mkdir(mode=0o755)
    private(instance / '.demo-id', data['id'])
    public = instance / 'public'
    (instance / 'private-tmp').mkdir(mode=0o700)
    password = secrets.token_urlsafe(32)
    account = literal(name) + '@' + literal(data['db'].get('userHost', 'localhost'))
    stage = 'database-provisioning'
    try:
        if provider:
            provider.create(instance, name, password)
            admin = temp / 'instance.cnf'
            defaults(admin, dict(data['db'], user=name, password=password))
            for attempt in range(30):
                try:
                    sql(admin, 'SELECT 1', name)
                    break
                except subprocess.CalledProcessError:
                    if attempt == 29:
                        raise
                    time.sleep(5)
        else:
            sql(admin, 'CREATE DATABASE `' + name + '` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci; CREATE USER ' + account + ' IDENTIFIED BY ' + literal(password) + '; GRANT SELECT,INSERT,UPDATE,DELETE,CREATE,DROP,ALTER,INDEX ON `' + name.replace('_', '\\_') + '`.* TO ' + account + ';')
        stage = 'source-copy'
        copy_source(source, public)
        rebase_theme_assets(public, data['id'])
        stage = 'source-read'
        sourceconf = temp / 'source.cnf'
        defaults(sourceconf, data['sourceDb'])
        source_name = data['sourceDb']['name']
        if not re.fullmatch(r'[A-Za-z0-9_]+', source_name) or source_name == name:
            raise ValueError('Invalid source database')
        tables = sql(sourceconf, 'SHOW TABLES', source_name).splitlines()
        prefixes = [t[:-7] for t in tables if t.endswith('options') and t[:-7] + 'posts' in tables]
        if len(prefixes) != 1 or not re.fullmatch(r'[A-Za-z0-9_]+', prefixes[0]):
            raise ValueError('Unsupported source tables')
        table_prefix = prefixes[0]
        old_urls = sql(sourceconf, 'SELECT option_value FROM `' + table_prefix + "options` WHERE option_name IN ('home','siteurl')", source_name).splitlines()
        dump = temp / 'database.sql'
        with dump.open('wb') as out:
            os.chmod(dump, 0o600)
            subprocess.run(['mysqldump', '--defaults-extra-file=' + str(sourceconf), '--single-transaction', '--quick', '--skip-lock-tables', '--skip-add-locks', '--skip-triggers', '--no-tablespaces', source_name], stdout=out, stderr=subprocess.PIPE, check=True)
        stage = 'database-import'
        with dump.open('rb') as inp:
            run(['mysql', '--defaults-extra-file=' + str(admin), '--database=' + name], stdin=inp)
        url = data['origin'].rstrip('/') + '/' + data['id']
        stage = 'wordpress-config'
        config = '<?php\n'
        values = {'DB_NAME': name, 'DB_USER': name, 'DB_PASSWORD': password, 'DB_HOST': str(data['db']['host']) + ':' + str(data['db']['port']), 'DB_CHARSET': 'utf8mb4', 'DB_COLLATE': '', 'WP_HOME': url, 'WP_SITEURL': url, 'DEMO_ID': data['id'], 'DEMO_DASHBOARD_SLUG': data['dashboardSlug'], 'COOKIEHASH': data['id'], 'COOKIEPATH': '/' + data['id'] + '/', 'SITECOOKIEPATH': '/' + data['id'] + '/', 'ADMIN_COOKIE_PATH': '/' + data['id'] + '/', 'UPLOADS': 'wp-content/uploads', 'WP_TEMP_DIR': str(instance / 'private-tmp')}
        for key in ['AUTH_KEY', 'SECURE_AUTH_KEY', 'LOGGED_IN_KEY', 'NONCE_KEY', 'AUTH_SALT', 'SECURE_AUTH_SALT', 'LOGGED_IN_SALT', 'NONCE_SALT']:
            values[key] = secrets.token_urlsafe(48)
        for key, value in values.items():
            config += 'define(' + literal(key) + ', ' + literal(value) + ');\n'
        for key in ['DISALLOW_FILE_EDIT', 'DISALLOW_FILE_MODS', 'DISABLE_WP_CRON', 'WP_HTTP_BLOCK_EXTERNAL', 'AUTOMATIC_UPDATER_DISABLED', 'FORCE_SSL_ADMIN']:
            config += 'define(' + literal(key) + ', true);\n'
        config += "define('DEMO_EXPIRES_AT', " + str(math.ceil(time.time()) + 86400) + ");\n$table_prefix = " + literal(table_prefix) + ';\n'
        private(instance / 'config.php', config)
        # FPM must run as the worker account or share a controlled readable group.
        (public / 'wp-config.php').write_text("<?php\nrequire dirname(__DIR__) . '/config.php';\nif (!defined('ABSPATH')) define('ABSPATH', __DIR__ . '/');\nrequire_once ABSPATH . 'wp-settings.php';\n")
        mu = public / 'wp-content/mu-plugins'
        # Blueprint mu-plugins are privileged code; use only the demo guard.
        if mu.exists():
            shutil.rmtree(mu)
        mu.mkdir(parents=True, mode=0o755)
        shutil.copyfile(HERE / 'demo-guard.php', mu / 'demo-guard.php')
        prep = temp / 'prepare.json'
        private(prep, json.dumps({'username': data['username'], 'password': data['password']}))
        env = dict(os.environ, TUNCA_DEMO_PREPARE=str(prep))
        stage = 'wordpress-runtime'
        # The managed Node service can resolve `php` to the host's legacy PHP 5.6.
        # Invoke the WP-CLI phar with the demo host's PHP explicitly, not its shebang.
        php = shutil.which(data.get('phpBinary') or ('/usr/local/php84/bin/php' if provider else 'php'))
        wp = shutil.which('wp')
        if not php or not wp:
            raise RuntimeError('WordPress command runtime unavailable')
        run([php, '-r', 'exit(version_compare(PHP_VERSION, "8.0", ">=") && extension_loaded("mysqli") ? 0 : 1);'])
        cli = [php, wp, '--path=' + str(public), '--skip-plugins', '--skip-themes']
        stage = 'wordpress-prepare'
        run(cli + ['eval-file', str(HERE / 'prepare-clone.php')], env=env)
        stage = 'url-rewrite'
        for old in set(old_urls):
            if old.startswith(('https://', 'http://')):
                run(cli + ['search-replace', old.rstrip('/'), url, '--all-tables-with-prefix', '--precise', '--skip-columns=guid', '--quiet'])
        stage = 'wordpress-finalize'
        run(cli + ['option', 'update', 'home', url])
        run(cli + ['option', 'update', 'siteurl', url])
        run(cli + ['rewrite', 'flush'])
        deployed_at = int(time.time() * 1000)
        expires_at = deployed_at + 86400000
        final_config = re.sub(r"define\('DEMO_EXPIRES_AT', [0-9]+\);", "define('DEMO_EXPIRES_AT', " + str(math.ceil(deployed_at / 1000) + 86400) + ');', config)
        private(instance / 'config.next.php', final_config)
        os.replace(instance / 'config.next.php', instance / 'config.php')
        private(instance / '.ready', 'ready\n')
        return {'ok': True, 'deployedAt': deployed_at, 'expiresAt': expires_at}
    except Exception as error:
        if not hasattr(error, 'demo_code'):
            error.demo_code = stage + '-failed'
        try:
            destroy(data, instance, name, admin)
        except Exception:
            pass  # Backend cleanup retries retain the ownership record.
        raise


def timed_out(_signal, _frame):
    raise TimeoutError('Demo operation timed out')


def main():
    os.umask(0o022)
    signal.signal(signal.SIGALRM, timed_out)
    signal.alarm(840)
    data = json.load(sys.stdin)
    root, source, instance, name = validate(data)
    root.mkdir(parents=True, exist_ok=True, mode=0o755)
    with tempfile.TemporaryDirectory(prefix='tunca-demo-') as directory:
        temp = Path(directory)
        admin = temp / 'admin.cnf'
        if data['db'].get('provider') != 'hosting':
            defaults(admin, data['db'], admin=True)
        if sys.argv[1] == 'create':
            result = create(data, source, instance, name, admin, temp)
        elif sys.argv[1] == 'destroy':
            destroy(data, instance, name, admin)
            result = {'ok': True}
        else:
            raise ValueError('Invalid operation')
    signal.alarm(0)
    print(json.dumps(result))


if __name__ == '__main__':
    try:
        main()
    except Exception as error:
        print('Demo operation failed.', file=sys.stderr)
        print(json.dumps({'ok': False, 'error': getattr(error, 'demo_code', 'worker-failed')}))
        sys.exit(1)
