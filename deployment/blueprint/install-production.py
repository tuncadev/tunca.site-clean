"""One-time fresh install from a private, checksum-verified blueprint artifact."""
import json
import os
from pathlib import Path
import shutil
import subprocess

ROOT = Path('/home/citymody/tunca.site/blueprint')
AUTH_FILE = Path('/home/citymody/tunca.site/.blueprint.htpasswd')
PAYLOAD = Path(__file__).resolve().parent


def run(args, secret=None):
    result = subprocess.run(
        ['wp', '--path=' + str(ROOT)] + args,
        input=(secret + '\n') if secret else None,
        stdout=subprocess.PIPE, stderr=subprocess.PIPE, universal_newlines=True,
    )
    output = result.stdout + result.stderr
    if secret:
        output = output.replace(secret, '[redacted]')
    if result.returncode:
        raise RuntimeError(output)
    return output


if not ROOT.is_dir() or ROOT.is_symlink() or any(ROOT.iterdir()):
    raise SystemExit('Expected empty blueprint document root; refusing to overwrite files.')
settings = json.loads((PAYLOAD / 'install.json').read_text())
if settings['url'] != 'https://blueprint.tunca.site':
    raise SystemExit('Unexpected production URL.')

# The private artifact is extracted under umask 077. Public WordPress files must
# instead be traversable/readable by Apache, which is separate from the PHP user.
# Secret files below still receive explicit 0600 permissions.
os.umask(0o022)

# Put access protection in place before publishing WordPress files.
# Apache is not the PHP account user and cannot traverse the private shared directory.
# Only the password hash is readable; this file is outside all document roots.
if AUTH_FILE.exists():
    raise SystemExit('Blueprint authentication file already exists; refusing overwrite.')
shutil.copyfile(str(PAYLOAD / 'htpasswd'), str(AUTH_FILE))
os.chmod(str(AUTH_FILE), 0o644)
shutil.copyfile(str(PAYLOAD / '.htaccess'), str(ROOT / '.htaccess'))
os.chmod(str(ROOT / '.htaccess'), 0o644)
print(run(['core', 'download', '--version=7.1.2', '--skip-content']))
shutil.copyfile(str(PAYLOAD / 'wp-config.php'), str(ROOT / 'wp-config.php'))
os.chmod(str(ROOT / 'wp-config.php'), 0o600)

tables = run(['db', 'query', 'SHOW TABLES;', '--skip-column-names']).strip()
if tables:
    raise SystemExit('Production database is not empty; no installation was attempted.')
print('Verified production database is empty.')

mu = ROOT / 'wp-content/mu-plugins'
mu.mkdir(parents=True, exist_ok=True)
shutil.copyfile(str(PAYLOAD / 'blueprint-routing.php'), str(mu / 'blueprint-routing.php'))
os.chmod(str(mu / 'blueprint-routing.php'), 0o644)
print(run([
    'core', 'install', '--url=' + settings['url'], '--title=Tunca Blueprint',
    '--admin_user=' + settings['admin_user'], '--admin_email=' + settings['admin_email'],
    '--skip-email', '--prompt=admin_password',
], settings['admin_password']))
print(run(['option', 'update', 'blog_public', '0']))
print(run(['option', 'update', 'permalink_structure', '/%postname%/']))
print('Fresh production WordPress installed; no theme, ordinary plugins or database import.')
