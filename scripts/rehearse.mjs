// Disposable Linux rehearsal. No remote operations or live release path arguments.
import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { once } from 'node:events';
import { chmodSync, cpSync, existsSync, linkSync, mkdirSync, mkdtempSync, readFileSync,
  readlinkSync, renameSync, rmSync, symlinkSync, unlinkSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { pack, paths, root, verify } from './artifact.mjs';
import { smoke } from './smoke.mjs';

assert.equal(process.platform, 'linux');
const [folder, commit, digest] = process.argv.slice(2);
const original = verify(folder, commit, digest);
const lab = mkdtempSync(join(tmpdir(), 'observatory-lab-'));
const current = join(lab, 'current');
const config = join(lab, 'preview.Caddyfile');
const env = { PATH: process.env.PATH, HOME: lab, TMPDIR: lab, XDG_CONFIG_HOME: lab, XDG_DATA_HOME: lab,
  OBS_ROOT: join(current, 'dist') };
const caddy = (...args) => execFileSync('caddy', args, { env, encoding: 'utf8' });
const version = caddy('version').trim();
assert.match(version, /^v2\.11\.9 /);
console.log(version, lab);

function install(input, id, hash, label) {
  const target = join(lab, label);
  const data = verify(input, id, hash);
  mkdirSync(target);
  cpSync(input, target, { recursive: true, force: false, errorOnExist: true });
  verify(target, id, hash);
  const dirs = new Set();
  for (const path of paths) {
    const file = join(target, 'dist', path);
    chmodSync(file, 0o444);
    for (let d = dirname(file); d !== target; d = dirname(d)) dirs.add(d);
  }
  for (const dir of dirs) chmodSync(dir, 0o555);
  chmodSync(join(target, 'manifest.json'), 0o400);
  chmodSync(target, 0o511);
  verify(target, id, hash);
  return { target, data, id, hash };
}

function select(release) {
  if (!release) return unlinkSync(current);
  verify(release.target, release.id, release.hash);
  const next = join(lab, 'next');
  symlinkSync(release.target, next);
  renameSync(next, current);
  assert.equal(readlinkSync(current), release.target);
}

async function promote(release, previous, check) {
  select(release);
  try {
    await check(release);
  } catch (error) {
    select(previous);
    throw error;
  }
}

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
    for (let n = 0; n < 100; n++) {
      if (child.exitCode !== null) throw Error('Caddy stopped');
      if (await fetch(origin).catch(() => null)) break;
      await delay(50);
    }
    const check = async release => {
      assert.equal(readlinkSync(current), release.target);
      verify(release.target, release.id, release.hash);
      await smoke(origin, release.data, publicPolicy);
    };
    await run(check, origin);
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
await serve(false, async (check, origin) => {
  await assert.rejects(promote(b, null, async () => { throw Error('failed smoke'); }), /failed smoke/);
  assert.equal(existsSync(current), false);
  assert.notEqual((await fetch(origin)).status, 200);
  await promote(a, null, check);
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
  await assert.rejects(promote(b, a, () => smoke(origin, a.data)), /robots.txt/);
  await check(a);
  await promote(b, a, check);
  console.log('Withdrawal, A, rejected inputs, induced smoke failure, rollback A and B passed');
});
await serve(false, async check => {
  await check(b);
  const restored = install(backup, priorId, priorHash, 'restored');
  await promote(restored, b, check);
  await promote(b, restored, check);
});
await serve(true, async check => check(b));
console.log('Restart, backup restore and loopback production header policy passed');
