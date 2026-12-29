import test from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, linkSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync,
  symlinkSync, writeFileSync, readlinkSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { files } from '../scripts/candidate.mjs';
import { pack, paths, sha256, verify } from '../scripts/artifact.mjs';

const commit = 'a'.repeat(40);
const info = { commit, run: '123', pr: '9' };
function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'review-test-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const dist = join(root, 'dist');
  for (const [path, content] of files) {
    const target = join(dist, path);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, content);
  }
  return { root, dist, folder: join(root, 'candidate') };
}

test('deterministic canonical manifest covers exactly the generated public files', t => {
  const { root, dist, folder } = fixture(t);
  const hash = pack(dist, folder, files, info);
  assert.equal(pack(dist, join(root, 'second'), files, info), hash);
  assert.throws(() => pack(dist, folder, files, info), /EEXIST/);
  const manifest = JSON.parse(readFileSync(join(folder, 'manifest.json')));
  assert.deepEqual(manifest, { version: 1, ...info, files: [...files.keys()].sort().map(path =>
    ({ path, sha256: sha256(files.get(path)) })) });
  assert.deepEqual(paths, [...files.keys()].sort());
  assert.equal(verify(folder, commit, hash).size, paths.length);
  assert.throws(() => verify(folder, 'b'.repeat(40), hash), /commit/);
  assert.throws(() => verify(folder, commit, '0'.repeat(64)), /digest/);
  for (const invalid of [{ run: '../local' }, { pr: '5\nkey=value' }, { commit: 'HEAD' }]) {
    assert.throws(() => pack(dist, join(root, 'invalid'), files, { ...info, ...invalid }), /Invalid/);
  }
});

test('reject unsafe, duplicated, unsorted and incomplete manifest entries even with a new digest', t => {
  const { dist, folder } = fixture(t);
  pack(dist, folder, files, info);
  const path = join(folder, 'manifest.json');
  const original = JSON.parse(readFileSync(path));
  for (const mutate of [
    ...['../private', '/index.html', 'C:\\temp', 'index.html:stream', 'a/../index.html',
      'projects\\index.html', '%2e%2e', 'INDEX.HTML'].map(name => m => m.files[0].path = name),
    m => m.files.pop(), m => m.files.reverse(), m => m.files.push(m.files[0]),
    m => m.extra = 'unexpected', m => m.files[0].sha256 = '0'.repeat(64)
  ]) {
    const data = structuredClone(original);
    mutate(data);
    const bytes = JSON.stringify(data, null, 2) + '\n';
    writeFileSync(path, bytes);
    assert.throws(() => verify(folder, commit, sha256(bytes)), /manifest/);
  }
});

test('both sides reject missing, extra, edited, hard-linked and redirected output', t => {
  const { root, dist, folder } = fixture(t);
  const hash = pack(dist, folder, files, info);
  const attacks = [
    dir => rmSync(join(dir, 'index.html')),
    dir => writeFileSync(join(dir, 'site.css'), 'changed'),
    dir => writeFileSync(join(dir, 'resume/extra.pdf'), 'extra'),
    dir => writeFileSync(join(dir, '.env'), 'test'),
    dir => mkdirSync(join(dir, 'empty')),
    dir => writeFileSync(join(dir, 'projects', 'test.html'), 'extra'),
    dir => linkSync(join(dir, 'index.html'), join(root, 'alias-' + dir.split(/[\\/]/).at(-2))),
    dir => {
      const target = join(dir, 'projects');
      rmSync(target, { recursive: true });
      symlinkSync(join(dist, 'projects'), target, 'junction');
    }
  ];
  for (const [i, attack] of attacks.entries()) {
    const copy = join(root, 'copy-' + i);
    cpSync(folder, copy, { recursive: true });
    const changed = join(copy, 'dist');
    attack(changed);
    assert.throws(() => verify(copy, commit, hash));
    assert.throws(() => pack(changed, join(root, 'reject'), files, info));
    assert.equal(existsSync(join(root, 'reject')), false);
  }
  const alias = join(root, 'redirect');
  symlinkSync(folder, alias, 'junction');
  assert.throws(() => verify(alias, commit, hash), /unlinked/);
  assert.throws(() => verify(alias + '/', commit, hash), /unlinked/);
  const linkedDist = join(root, 'linked-dist');
  symlinkSync(dist, linkedDist, 'junction');
  assert.throws(() => pack(linkedDist + '/', join(root, 'reject'), files, info), /unlinked/);
  writeFileSync(join(folder, 'README.md'), 'extra');
  assert.throws(() => verify(folder, commit, hash), /package/);
});

test('dry run: verify before switching, reject damaged release and roll back failed smoke', t => {
  const { root, dist } = fixture(t);
  const current = join(root, 'current');
  const hashes = new Map();
  for (const id of ['a', 'b', 'c'].map(c => c.repeat(40))) {
    hashes.set(id, pack(dist, join(root, id), files, { commit: id }));
  }
  const [previous, candidate, broken] = hashes.keys();
  writeFileSync(join(root, broken, 'dist/index.html'), 'tampered');
  // Windows rename cannot portably replace a junction. Exercise the same atomic
  // switch with a pointer file there, and the actual symlink on Linux CI.
  const windows = process.platform === 'win32';
  const active = () => windows ? readFileSync(current, 'utf8') : readlinkSync(current);
  function switchTo(id) {
    verify(join(root, id), id, hashes.get(id));
    const next = join(root, 'next');
    if (windows) writeFileSync(next, id, { flag: 'wx' });
    else symlinkSync(id, next);
    renameSync(next, current);
  }
  function smoke(id) {
    assert.equal(active(), id);
    const live = windows ? join(root, active()) : current;
    for (const name of paths) assert.deepEqual(readFileSync(join(live, 'dist', name)), Buffer.from(files.get(name)));
  }
  switchTo(previous);
  assert.throws(() => switchTo(broken), /hash/);
  smoke(previous);
  switchTo(candidate);
  smoke(candidate);
  try {
    smoke(previous); // intentionally require the wrong revision to force rollback
  } catch (error) {
    assert.equal(error.code, 'ERR_ASSERTION');
    switchTo(previous);
  }
  smoke(previous);
});

for (const extension of ['.pdf', '.png']) test('matching forged digest cannot replace ' + extension, t => {
  const { folder, dist } = fixture(t);
  pack(dist, folder, files, info);
  const manifest = join(folder, 'manifest.json');
  const record = JSON.parse(readFileSync(manifest));
  const entry = record.files.find(f => f.path.endsWith(extension));
  const path = join(folder, 'dist', entry.path);
  const bytes = readFileSync(path);
  bytes[100] ^= 1;
  writeFileSync(path, bytes);
  entry.sha256 = sha256(bytes);
  const modified = JSON.stringify(record, null, 2) + '\n';
  writeFileSync(manifest, modified);
  assert.throws(() => verify(folder, commit, sha256(modified)), /Resume bytes|share image/);
});
