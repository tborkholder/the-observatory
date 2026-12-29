import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawn, spawnSync } from 'node:child_process';
import { once } from 'node:events';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { copySite } from './fixture-site.mjs';
import { files, routes } from '../scripts/candidate.mjs';
import { modules } from '../scripts/assets.mjs';
import { pathToFileURL } from 'node:url';
import { sha256 } from '../scripts/artifact.mjs';
import { smoke } from '../scripts/smoke.mjs';
import { origin } from '../src/content/site.mjs';
import { reviewedResume } from '../src/content/resume.mjs';

test('discovery inventory and compressed first-load budgets', () => {
  assert.equal(files.get('robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${origin}/sitemap.xml\n`);
  assert.deepEqual([...files.get('sitemap.xml').matchAll(/<loc>(.*?)<\/loc>/g)].map(m => m[1]),
    routes.map(route => origin + route));
  const size = name => gzipSync(files.get(name)).length;
  assert.ok(modules.reduce((sum, name) => sum + size(name), 0) <= 60 * 1024);
  const total = ext => [...files.keys()].filter(n => n.endsWith(ext)).reduce((sum, n) => sum + size(n), 0);
  assert.ok(total('.mjs') <= 150000);
  assert.ok(total('.css') <= 50000);
  const png = files.get('observatory.png');
  assert.equal(sha256(png), '8ed5a655c7d6a462ade08466f0e11d49b5fbc6b4665fe9710f514199c1a16161');
  assert.equal(png.readUInt32BE(16), 1200);
  assert.equal(png.readUInt32BE(20), 630);
  assert.ok(png.length <= 250 * 1024);
});

function expectFailure(cwd, args, message) {
  const result = spawnSync(process.execPath, ['scripts/preview.mjs', ...args], {
    cwd, encoding: 'utf8', timeout: 8000
  });
  assert.equal(result.status, 1, result.stderr);
  assert.match(result.stderr, message);
  if (/busy/.test(result.stderr)) assert.doesNotMatch(result.stderr, /\n\s+at |node:|EADDRINUSE/);
}

async function serve(cwd, args, run) {
  const child = spawn(process.execPath, ['scripts/preview.mjs', ...args, '0'], { cwd });
  const closed = once(child, 'close');
  let errors = '';
  child.stderr.on('data', data => errors += data);
  try {
    const line = await Promise.race([once(child.stdout, 'data'), closed]);
    const match = String(line[0]).match(/^Preview at (http:\/\/127\.0\.0\.1:(\d+))\//);
    assert.ok(match, errors);
    expectFailure(cwd, [...args, match[2]], /busy.*Ctrl\+C.*free port/);
    await run(match[1]);
  } finally {
    child.kill();
    await closed;
  }
}

for (const pending of [false, true]) test('both preview modes, pending PDF = ' + pending, async t => {
  const dir = mkdtempSync(join(tmpdir(), 'preview-test-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const cwd = join(dir, 'repo');
  mkdirSync(cwd);
  copySite(cwd);
  const expected = new Map(files);
  if (pending) {
    const descriptor = join(cwd, 'src/content/resume.mjs');
    writeFileSync(descriptor, readFileSync(descriptor, 'utf8').replace('= reviewedResume;', '= null;'));
    rmSync(join(cwd, reviewedResume.sourcePath));
    expected.delete(reviewedResume.outputPath);
  }
  expectFailure(cwd, [], /npm run build/);
  execFileSync(process.execPath, ['scripts/build.mjs'], { cwd });
  if (pending) expected.set('resume/index.html', readFileSync(join(cwd, 'dist/resume/index.html')));
  // Give the verifier a real clean, disposable checkout, independent of the developer's tree.
  const git = (...args) => execFileSync('git', args, { cwd, encoding: 'utf8' }).trim();
  git('init', '-q');
  writeFileSync(join(cwd, '.gitignore'), 'dist/\n');
  git('add', '-A');
  git('-c', 'user.name=Fixture', '-c', 'user.email=test@example.invalid', '-c', 'commit.gpgSign=false',
    'commit', '-qm', 'test');
  const folder = join(dir, 'review');
  const { pack } = await import(pathToFileURL(join(cwd, 'scripts/artifact.mjs')));
  const digest = pack(join(cwd, 'dist'), folder, expected, { commit: git('rev-parse', 'HEAD') });
  const review = ['--review', folder, digest];
  expectFailure(cwd, ['--review', folder, '0'.repeat(64)], /digest differs/);
  for (const args of [[], review]) {
    for (const port of ['', '1.2', '1e3', '-1', '65536', 'abc']) {
      expectFailure(cwd, [...args, port], /integer port/);
    }
    await serve(cwd, args, async url => {
      await smoke(url, expected);
      if (pending) assert.equal((await fetch(url + reviewedResume.href)).status, 404);
    });
  }
});
