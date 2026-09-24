"""Install the empty production demo gateway; schedule cleanup via the hosting API."""
import os
from pathlib import Path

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
print('Installed demo gateway. Register independent cleanup through the hosting cron API, not crontab -e.')
