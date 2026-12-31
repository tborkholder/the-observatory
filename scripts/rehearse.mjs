// Disposable Linux rehearsal. No remote operations or live release path arguments.
import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { once } from 'node:events';
import { cpSync, linkSync, readFileSync,
  readlinkSync, rmSync, symlinkSync, unlinkSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { laboratory, source } from './installation.mjs';
import { join, resolve } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { pack, root } from './artifact.mjs';
import { smoke } from './smoke.mjs';

assert.equal(process.platform, 'linux');
const [folder, commit, digest] = process.argv.slice(2);
assert.equal(process.argv.length, 5);
process.umask(0o077);
const original = source(folder, commit, digest);
const { lab, current, install, begin, validate, state } = laboratory();
const config = join(lab, 'preview.Caddyfile');
const env = { PATH: process.env.PATH, HOME: lab, TMPDIR: lab, XDG_CONFIG_HOME: lab, XDG_DATA_HOME: lab,
  OBS_ROOT: join(current, 'dist') };
const caddy = (...args) => execFileSync('caddy', args, { env, encoding: 'utf8' });
const version = caddy('version').trim();
assert.match(version, /^v2\.11\.9 /);
console.log(version, lab);
function event(action, status) {
  console.log('LAB ' + JSON.stringify({ action, status, pointer: state() }));
}
event('linuxBytes', 'passed');

async function serve(publicPolicy, run) {
  const probe = createServer();
  probe.listen(0, '127.0.0.1');
  await once(probe, 'listening');
  env.OBS_PORT = String(probe.address().port);
  probe.close();
  await once(probe, 'close');
  const origin = 'http://127.0.0.1:' + env.OBS_PORT;
  const template = readFileSync(join(root, 'docs/operations/caddy/preview.Caddyfile'), 'utf8');
  writeFileSync(config, publicPolicy ? template.replace(' private ', ' public ') : template);
  const args = ['--adapter', 'caddyfile', '--config', config];
  const adapted = JSON.parse(caddy('adapt', ...args, '--validate'));
  assert.equal(adapted.admin.disabled, true);
  const servers = Object.values(adapted.apps.http.servers);
  assert.equal(servers.length, 1);
  assert.deepEqual(servers[0].listen, ['127.0.0.1:' + env.OBS_PORT]);
  assert.equal(servers[0].automatic_https.disable, true);
  const child = spawn('caddy', ['run', ...args], { env, stdio: ['ignore', 'ignore', 'inherit'] });
  const closed = once(child, 'close');
  try {
    let listening = false;
    for (let n = 0; n < 100; n++) {
      if (child.exitCode !== null) throw Error('Caddy stopped');
      if (await fetch(origin, { redirect: 'manual', signal: AbortSignal.timeout(1000) }).catch(() => null)) {
        listening = true;
        break;
      }
      await delay(50);
    }
    if (!listening || child.exitCode !== null) throw Error('Lab listener unavailable');
    const check = async release => {
      assert.equal(readlinkSync(current), release.target);
      await smoke(origin, validate(release), publicPolicy);
    };
    const promote = async (next, prior, probe = check) => {
      try {
        await begin(next, prior)(probe, async () => {
          const response = await fetch(origin, { redirect: 'manual' });
          assert.equal(response.status, 404);
        });
        event('activation', 'passed');
      } catch (error) {
        event('activation', 'failed');
        if (error instanceof AggregateError) event('recovery', 'failed');
        throw error;
      }
    };
    await run(check, origin, promote);
  } finally {
    child.kill();
    await closed;
  }
}

cpSync(join(root, 'docs/operations/caddy/common.caddy'), join(lab, 'common.caddy'));
// Parse only. Never start the public listener or request certificates.
caddy('adapt', '--adapter', 'caddyfile', '--config', join(root, 'docs/operations/caddy/production.Caddyfile'));
const incoming = join(lab, 'incoming');
cpSync(resolve(folder), incoming, { recursive: true });
const b = install(incoming, commit, digest, 'B');
assert.throws(() => install(incoming, commit, digest, 'B'), /EEXIST/);

// Deliberately distinguish A on the wire even though the route set is identical.
const synthetic = join(lab, 'synthetic');
cpSync(join(incoming, 'dist'), synthetic, { recursive: true });
const fixture = new Map(original);
fixture.set('robots.txt', Buffer.from('# rehearsal A\n'));
writeFileSync(join(synthetic, 'robots.txt'), fixture.get('robots.txt'));
const prior = join(lab, 'prior');
const priorId = 'a'.repeat(40);
const priorHash = pack(synthetic, prior, fixture, { commit: priorId });
const a = install(prior, priorId, priorHash, 'A');
const backup = join(lab, 'backup');
cpSync(prior, backup, { recursive: true });
await serve(false, async (check, origin, promote) => {
  await assert.rejects(promote(b, null, () => smoke(origin, a.data)), error =>
    error.message.includes('withdrawal verified') && error.cause.message.includes('/robots.txt'));
  event('withdrawal', 'passed');
  await promote(a, null);
  const css = join(incoming, 'dist/site.css');
  for (const change of [
    () => writeFileSync(css, 'changed'), () => unlinkSync(css),
    () => writeFileSync(join(incoming, 'dist/extra'), 'extra'),
    () => linkSync(css, join(lab, 'alias')),
    () => { unlinkSync(css); symlinkSync(join(b.target, 'dist/site.css'), css); },
    () => writeFileSync(join(incoming, 'manifest.json'), 'corrupt')
  ]) {
    change();
    assert.throws(() => install(incoming, commit, digest, 'C'));
    assert.equal(readlinkSync(current), a.target);
    rmSync(incoming, { recursive: true });
    cpSync(folder, incoming, { recursive: true });
  }
  assert.throws(() => install(incoming, commit, priorHash, 'C'), /digest/);
  await check(a);
  await assert.rejects(promote(b, a, release => release === b ? smoke(origin, a.data) : check(release)),
    error => error.message.includes('rollback verified') && error.cause.message.includes('/robots.txt'));
  await check(a);
  event('rollback', 'passed');
  await promote(b, a, check);
  event('stage', 'passed');
  console.log('Withdrawal, A, rejected inputs, induced smoke failure, rollback A and B passed');
});
await serve(false, async (check, origin, promote) => {
  await check(b);
  event('restart', 'passed');
  const broken = join(lab, 'broken-backup');
  cpSync(backup, broken, { recursive: true });
  writeFileSync(join(broken, 'dist/site.css'), 'changed');
  assert.throws(() => install(broken, priorId, priorHash, 'damaged'), /hash/);
  await check(b);
  const restored = install(backup, priorId, priorHash, 'restored');
  await promote(restored, b, check);
  event('backupRestore', 'passed');
  await promote(b, restored, check);
});
await serve(true, async check => check(b));
event('publicPolicy', 'passed');
console.log('Restart, backup restore and loopback production header policy passed');
