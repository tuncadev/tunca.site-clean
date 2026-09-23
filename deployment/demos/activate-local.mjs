// Local-only system activation. Read secrets privately; never pass them as command arguments.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const project = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
process.loadEnvFile(path.join(project, '.env'));
process.loadEnvFile(path.join(os.homedir(), '.codex/.env'));
const e = process.env, state = path.join(project, 'var/demos');
if (e.DEMO_ORIGIN !== 'https://demos.tunca.local' || e.DEMO_DB_PREFIX !== 'tunca_demo_' || e.DEMO_DB_ADMIN_USER !== 'tunca_demo_manager') throw Error('Local-only configuration expected.');
function run(command,args,input) {
 const result=spawnSync(command,args,{input,encoding:'utf8'});
 if(result.status!==0) throw Error(`${command} operation failed; private diagnostics withheld.`);
 return result.stdout;
}
const sudo = args => run('sudo',['-S','-p','',...args],e.SUDO_PASSWORD+'\n');
const quote = value => '"'+String(value).replaceAll('\\','\\\\').replaceAll('"','\\"')+'"';
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'tunca-demo-setup-'));
try {
 const conf=path.join(temp,'mysql.cnf');
 fs.writeFileSync(conf,`[client]\nhost=${quote(e.MYSQL_HOST||'127.0.0.1')}\nport=${e.MYSQL_PORT||3306}\nuser=${quote(e.MYSQL_USER||'root')}\npassword=${quote(e.MYSQL_ROOT_PASSWORD)}\n`,{mode:0o600});
 if(!/^[a-f0-9]{64}$/.test(e.DEMO_DB_ADMIN_PASSWORD))throw Error('Expected generated manager password.');
 const sql=`CREATE USER IF NOT EXISTS 'tunca_demo_manager'@'localhost' IDENTIFIED BY '${e.DEMO_DB_ADMIN_PASSWORD}';
GRANT CREATE USER ON *.* TO 'tunca_demo_manager'@'localhost';
GRANT SELECT (User) ON mysql.user TO 'tunca_demo_manager'@'localhost';
GRANT SELECT,INSERT,UPDATE,DELETE,CREATE,DROP,ALTER,INDEX ON \`tunca\\_demo\\_%\`.* TO 'tunca_demo_manager'@'localhost' WITH GRANT OPTION;`;
 run('mysql',['--defaults-extra-file='+conf],sql);
} finally {fs.rmSync(temp,{recursive:true,force:true});}
if(!fs.existsSync(path.join(state,'tls/cert.pem')))run('mkcert',['-cert-file',path.join(state,'tls/cert.pem'),'-key-file',path.join(state,'tls/key.pem'),'demos.tunca.local']);
const hosts=fs.readFileSync('/etc/hosts','utf8');
if(!hosts.split('\n').some(line=>!line.trim().startsWith('#')&&line.split(/\s+/).includes('demos.tunca.local'))){
 const target=path.join(state,'hosts');fs.writeFileSync(target,hosts.trimEnd()+'\n127.0.0.1 demos.tunca.local\n');sudo(['install','-m','644',target,'/etc/hosts']);
}
sudo(['install','-m','600',path.join(state,'nginx.conf'),'/etc/nginx/sites-available/demos.tunca.local.conf']);
sudo(['ln','-sfn','/etc/nginx/sites-available/demos.tunca.local.conf','/etc/nginx/sites-enabled/demos.tunca.local.conf']);
sudo(['install','-m','644',path.join(state,'php-fpm.conf'),'/etc/php/8.5/fpm/pool.d/tunca-demos.conf']);
sudo(['/usr/sbin/php-fpm8.5','-t']);sudo(['/usr/sbin/nginx','-t']);
const user=os.userInfo().username, data=path.join(os.homedir(),'.local/share/tunca-local/backend');
fs.writeFileSync(path.join(state,'cleanup.service'),`[Unit]\nDescription=Clean up expired local Tunca WordPress demos\n[Service]\nType=oneshot\nUser=${user}\nEnvironment=PATH=${process.env.PATH}\nExecStart=${process.execPath} ${project}/deployment/demos/cleanup.mjs ${project}/.env ${data}\nUMask=0077\nNoNewPrivileges=true\nPrivateTmp=true\n`,{mode:0o600});
fs.writeFileSync(path.join(state,'cleanup.timer'),'[Unit]\nDescription=Check temporary Tunca demos every minute\n[Timer]\nOnBootSec=60\nOnUnitActiveSec=60\nPersistent=true\n[Install]\nWantedBy=timers.target\n');
sudo(['install','-m','644',path.join(state,'cleanup.service'),'/etc/systemd/system/tunca-demo-cleanup.service']);
sudo(['install','-m','644',path.join(state,'cleanup.timer'),'/etc/systemd/system/tunca-demo-cleanup.timer']);
sudo(['systemctl','daemon-reload']);sudo(['systemctl','reload','php8.5-fpm']);sudo(['systemctl','reload','nginx']);
sudo(['systemctl','restart','tunca-local.service']);sudo(['systemctl','enable','--now','tunca-demo-cleanup.timer']);
console.log('Local demo gateway, dedicated PHP pool and cleanup timer activated.');
