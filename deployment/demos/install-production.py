"""Install the empty production demo gateway and its independent cleanup schedule."""
import os
from pathlib import Path
import subprocess

ROOT = Path('/home/citymody/tunca.site')
PUBLIC = ROOT / 'demo'
PRIVATE = ROOT / 'shared/demos'
if PUBLIC.is_symlink() or not PUBLIC.is_dir() or any(PUBLIC.iterdir()):
    raise SystemExit('Expected the empty demo document root.')
if PRIVATE.exists():
    raise SystemExit('Demo configuration already exists; review before replacing it.')
os.umask(0o077)
PRIVATE.mkdir(mode=0o700)
(PRIVATE / 'instances').mkdir(mode=0o700)
(PRIVATE / 'gateway-config.php').write_text("<?php return [\n"
    "'root' => '/home/citymody/tunca.site/shared/demos/instances',\n"
    "'database' => '/home/citymody/tunca.site/shared/backend/dashboard.sqlite',\n"
    "'slug' => 'mangojuice',\n];\n")
# Fail closed until a release containing the gateway has been activated.
(PUBLIC / 'index.php').write_text("<?php\n$file = '/home/citymody/tunca.site/www/current/demos/gateway.php';\n"
    "if (!is_file($file)) { http_response_code(503); exit('Demo unavailable.'); }\nrequire $file;\n")
(PUBLIC / '.htaccess').write_text("Options -Indexes\nDirectoryIndex index.php\nRewriteEngine On\nRewriteRule ^ index.php [END]\n")
for file in PUBLIC.iterdir():
    os.chmod(str(file), 0o644)
result = subprocess.run(['crontab', '-l'], stdout=subprocess.PIPE, stderr=subprocess.PIPE, universal_newlines=True)
if result.returncode and 'no crontab' not in result.stderr.lower():
    raise SystemExit('Cannot read existing crontab; gateway installed, cleanup not scheduled.')
previous = result.stdout
(PRIVATE / 'crontab.before').write_text(previous)
marker = '# tunca-disposable-demo-cleanup'
if marker in previous:
    raise SystemExit('Cleanup schedule already exists; refusing duplicate.')
command = ('* * * * * PATH=/usr/local/node26/bin:/usr/local/bin:/usr/bin:/bin '
    '/usr/local/node26/bin/node /home/citymody/tunca.site/www/current/demos/cleanup.mjs '
    '/home/citymody/tunca.site/shared/backend.env /home/citymody/tunca.site/shared/backend '
    '>> /home/citymody/tunca.site/shared/demos/cleanup.log 2>&1 ' + marker + '\n')
subprocess.run(['crontab', '-'], input=previous.rstrip() + '\n' + command, universal_newlines=True, check=True)
print('Installed demo gateway and independent cleanup schedule; application release still controls availability.')
