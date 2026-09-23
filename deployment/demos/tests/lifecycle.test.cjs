const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { Store } = require('../../runtime/backend/store');
const { Proposals } = require('../../runtime/backend/proposals');
const { Demos, DAY } = require('../../runtime/backend/demos');

function fixture(t, customRunner) {
 const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'demo-lifecycle-'));
 const store = new Store(directory, 'a'.repeat(64)); new Proposals(store);
 store.db.prepare("INSERT INTO proposals(id,title,created_at,updated_at) VALUES('proposal','Example',0,0)").run();
 let time = 1000000000, calls = [];
 const env = { DEMOS_ENABLED: 'true', SITE_ORIGIN: 'https://tunca.local', DEMO_ORIGIN: 'https://demos.tunca.local',
  DEMO_ROOT: path.join(directory, 'instances'), DEMO_BLUEPRINT_ROOT: path.join(directory, 'blueprint'), DEMO_WORKER: '/worker.py', DEMO_GATE_KEY: 'b'.repeat(64),
  DEMO_DB_HOST: '127.0.0.1', DEMO_DB_ADMIN_USER: 'manager', DEMO_DB_ADMIN_PASSWORD: 'secret',
  DEMO_SOURCE_DB_HOST: '127.0.0.1', DEMO_SOURCE_DB_NAME: 'seed', DEMO_SOURCE_DB_USER: 'seed', DEMO_SOURCE_DB_PASSWORD: 'secret' };
 const demos = new Demos(store, env, { start: false, now: () => time, runner: async (...args) => {
  calls.push(args[1]); if(customRunner) return customRunner(...args);
  return { ok:true, deployedAt:time, expiresAt:time+DAY };
 } });
 t.after(async () => {await Promise.all([...demos.tasks]); demos.close(); store.db.close(); fs.rmSync(directory,{recursive:true,force:true});});
 return { demos, calls, advance:ms=>time+=ms, now:()=>time, token:()=>demos.create('proposal').publishedUrl.split('/').pop() };
}
test('creation does not start expiry; delayed visit deploys once and starts 24h after readiness',async t=>{
 let release; const done=new Promise(resolve=>release=resolve);
 const f=fixture(t,async (_c,action)=>{if(action==='create'){await done;return {deployedAt:f.now(),expiresAt:f.now()+DAY};}return {ok:true};});
 const token=f.token(); const initial=f.demos.byToken(token);assert.equal(initial.expires_at,null);assert.equal(initial.deployed_at,null);
 f.advance(DAY*3);await Promise.all([f.demos.activate(token),f.demos.activate(token)]);
 assert.deepEqual(f.calls,['create']);assert.equal(f.demos.byToken(token).expires_at,null);
 f.advance(120000);release();await Promise.all([...f.demos.tasks]);
 const row=f.demos.byToken(token);assert.equal(row.deployed_at,f.now());assert.equal(row.expires_at,f.now()+DAY);assert(row.token_secret);assert(f.demos.serialize(row,true).publishedUrl.endsWith(token));assert(f.demos.permitted(row.id));
 await f.demos.activate(token);assert.deepEqual(f.calls,['create']);
 f.advance(DAY);assert(!f.demos.permitted(row.id));await f.demos.sweep();assert.equal(f.demos.byToken(token).status,'expired');
 await f.demos.activate(token);assert.deepEqual(f.calls,['create','destroy']);assert.equal(f.demos.byToken(token).credentials,'');assert.equal(f.demos.byToken(token).token_secret,'');
});
test('pending revocation consumes link without provisioning',async t=>{const f=fixture(t);const token=f.token();await f.demos.revoke(f.demos.byToken(token).id);await f.demos.activate(token);assert.deepEqual(f.calls,[]);assert.equal(f.demos.byToken(token).status,'revoked');});
test('failed provisioning is cleaned and cannot deploy again',async t=>{const f=fixture(t,async (_c,action)=>{if(action==='create')throw Error('private diagnostic');return {ok:true};});const token=f.token();await f.demos.activate(token);await Promise.all([...f.demos.tasks]);await f.demos.activate(token);assert.deepEqual(f.calls,['create','destroy']);assert.equal(f.demos.byToken(token).status,'failed');assert(!f.demos.serialize(f.demos.byToken(token)).error.includes('private diagnostic'));});
test('revoking while provisioning waits for worker then removes clone',async t=>{let release;const done=new Promise(r=>release=r);const f=fixture(t,async (_c,action)=>{if(action==='create')await done;return {deployedAt:f.now(),expiresAt:f.now()+DAY};});const token=f.token();await f.demos.activate(token);const id=f.demos.byToken(token).id;await f.demos.revoke(id);assert(!f.demos.permitted(id));release();await Promise.all([...f.demos.tasks]);assert.deepEqual(f.calls,['create','destroy']);assert.equal(f.demos.row(id).status,'revoked');});
test('cleanup failure denies access and retries later',async t=>{let failed=false;const f=fixture(t,async (_c,action)=>{if(action==='destroy'&&!failed){failed=true;throw Error();}return {deployedAt:f.now(),expiresAt:f.now()+DAY};});const token=f.token();await f.demos.activate(token);await Promise.all([...f.demos.tasks]);f.advance(DAY);await f.demos.sweep();const id=f.demos.byToken(token).id;assert.equal(f.demos.row(id).status,'cleanup_failed');assert(!f.demos.permitted(id));f.advance(60000);await f.demos.sweep();assert.equal(f.demos.row(id).status,'expired');});

test('owner sees revoked cleanup failure while public access remains revoked',async t=>{const f=fixture(t,async (_c,action)=>{if(action==='destroy')throw Error();return {deployedAt:f.now(),expiresAt:f.now()+DAY};});const token=f.token();await f.demos.activate(token);await Promise.all([...f.demos.tasks]);const id=f.demos.byToken(token).id;await f.demos.revoke(id);await Promise.all([...f.demos.tasks]);assert.equal(f.demos.serialize(f.demos.row(id),true).status,'cleanup_failed');assert.equal(f.demos.serialize(f.demos.row(id)).status,'revoked');assert(!f.demos.permitted(id));});
