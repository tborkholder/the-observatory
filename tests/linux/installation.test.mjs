import assert from 'node:assert/strict';
import test from 'node:test';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { chmodSync, readlinkSync, readFileSync, symlinkSync, unlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { active } from './fixture.mjs';

test('reject occupied release, malformed pointer, linked parent and writable input', async () => {
  const { lab, a, b, begin, current, install } = await active();
  const input = join(lab, 'a');
  assert.throws(() => install(input, a.id, a.hash, '../a'));
  assert.throws(() => install(input, a.id, a.hash, 'a'), /EEXIST/);
  symlinkSync(lab, join(lab, 'link'));
  assert.throws(() => install(join(lab, 'link/a'), a.id, a.hash, 'new'), /parent/);
  chmodSync(input, 0o777);
  assert.throws(() => install(input, a.id, a.hash, 'new'), /Unsafe/);
  unlinkSync(current);
  symlinkSync('../untrusted', current);
  assert.throws(() => begin(b, a), /pointer/);
  assert.throws(() => begin(b, null), /pointer/);
});

test('one transaction, prior checked before swap, no blind lock cleanup', async () => {
  const { begin, current, a, b } = await active();
  const activate = begin(b, a);
  assert.throws(() => begin(b, a), /Busy/);
  chmodSync(join(a.target, 'dist'), 0o755);
  await assert.rejects(activate(() => assert.fail()), /Unsafe/);
  assert.equal(readlinkSync(current), a.target);
  assert.throws(() => begin(b, a), /stale/);
});

test('a changed recovery journal stops the swap', async () => {
  const { lab, begin, state, a, b } = await active();
  const activate = begin(b, a);
  const journal = join(lab, 'transaction/prior.json');
  chmodSync(journal, 0o600);
  writeFileSync(journal, '{}');
  chmodSync(journal, 0o400);
  await assert.rejects(activate(() => assert.fail()), /record changed/);
  assert.equal(state(), 'a');
  assert.throws(() => begin(b, a), /stale/);
});

test('failed rollback health preserves evidence and blocks the next activation', async () => {
  const { begin, a, b, current } = await active();
  const checked = [];
  await assert.rejects(begin(b, a)(release => {
    checked.push(release.id);
    throw Error('simulated response failure');
  }), /Recovery failed/);
  assert.deepEqual(checked, [b.id, a.id]);
  assert.equal(readlinkSync(current), a.target);
  assert.throws(() => begin(b, a), /stale/);
});

test('untrusted prior stops recovery without switching to it', async () => {
  const { begin, a, b, current } = await active();
  await assert.rejects(begin(b, a)(() => {
    chmodSync(join(a.target, 'manifest.json'), 0o600);
    throw Error('simulated failure');
  }), /Recovery failed/);
  assert.equal(readlinkSync(current), b.target);
  assert.throws(() => begin(a, b), /stale/);
});

for (const phase of ['before', 'after']) test('process interruption ' + phase + ' swap leaves journal and exact pointer', () => {
  const result = spawnSync(process.execPath, [fileURLToPath(new URL('interrupt.mjs', import.meta.url)), phase],
    { encoding: 'utf8' });
  assert.equal(result.status, phase === 'before' ? 72 : 73);
  const lab = result.stdout;
  assert.match(lab, /^\/tmp\/observatory-lab-[a-zA-Z0-9]+$/);
  const journal = JSON.parse(readFileSync(join(lab, 'transaction/prior.json')));
  assert.equal(journal.previous.id, 'a'.repeat(40));
  assert.equal(journal.next.id, 'b'.repeat(40));
  assert.equal(readlinkSync(join(lab, 'current')), phase === 'before' ? journal.previous.target : journal.next.target);
});
