"""Explicitly authorized one-time reset; never run automatically in CI."""
from datetime import datetime, timezone
from pathlib import Path
import json
import os
import shutil
import subprocess
import sys

root = Path('/home/citymody/tunca.site')
if sys.argv[1:] != ['--reset-tunca-site']:
    raise SystemExit('Requires explicit --reset-tunca-site; this deletes the old site.')
if root.is_symlink() or root.resolve() != root or not root.is_dir():
    raise SystemExit('Unexpected site root')
if subprocess.check_output(['id', '-un'], universal_newlines=True).strip() != 'citymody':
    raise SystemExit('Unexpected account')
if (root / 'www/.tunca-launcher').exists():
    raise SystemExit('New launcher already exists; refusing a repeated reset.')
if any(os.path.ismount(p) for p in root.rglob('*')):
    raise SystemExit('Unexpected mount under site root')

backups = Path('/home/citymody/tunca-site-backups')
backups.mkdir(mode=0o700, exist_ok=True)
stamp = datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%SZ')
archive = backups / ('before-static-reset-' + stamp + '.tar.gz')
os.umask(0o077)
subprocess.run(['tar', '-czf', str(archive), '-C', str(root.parent), root.name], check=True)
subprocess.run(['tar', '-tzf', str(archive)], stdout=subprocess.DEVNULL, check=True)
print('Recovery archive:', archive, flush=True)
for child in root.iterdir():
    if child.is_symlink() or not child.is_dir():
        child.unlink()
    else:
        shutil.rmtree(child)

for directory in ['www', 'next-releases', 'deploy-incoming', 'deploy-state']:
    (root / directory).mkdir(mode=0o750)
bootstrap = root / 'next-releases' / ('0' * 40)
bootstrap.mkdir(mode=0o750)
(bootstrap / 'server.js').write_text(
    "require('node:http').createServer((req,res)=>{res.writeHead(503,{'Content-Type':'text/plain; charset=utf-8','Retry-After':'120'});res.end('Site deployment in progress.');}).listen(Number(process.env.PORT||3000),process.env.HOSTNAME||'127.0.0.1');\n"
)
(bootstrap / 'REVISION').write_text('0' * 40 + '\n')
(root / 'www/current').symlink_to('../next-releases/' + '0' * 40)
(root / 'www/server.js').write_text(
    "const fs=require('node:fs');const path=require('node:path');const root=fs.realpathSync(path.join(__dirname,'current'));process.chdir(root);require(path.join(root,'server.js'));\n"
)
(root / 'www/package.json').write_text(json.dumps({
    'name': 'tunca-production-launcher', 'private': True,
    'scripts': {'start': 'node --max-old-space-size=768 server.js'},
}, indent=2) + '\n')
(root / 'www/.tunca-launcher').touch()
print('Cleared the site root and installed the Tunca launcher; no sibling sites changed.')
