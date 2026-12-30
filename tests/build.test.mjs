import { pendingText, reviewedResume } from '../src/content/resume.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copySite, omitStoryLinks } from './fixture-site.mjs';
import { linkSync, mkdirSync, renameSync, symlinkSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import fixture from './fixtures/project-registry.json' with { type: 'json' };
import registry from '../src/content/registry.json' with { type: 'json' };
import { projectPath } from '../src/contracts/validate-registry.mjs';
import { modules, sceneFile } from '../scripts/assets.mjs';

function sandbox(t) {
  const cwd = mkdtempSync(join(tmpdir(), 'observatory-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  copySite(cwd);
  const output = join(cwd, 'dist');
  const read = name => readFileSync(join(output, name), /\.(pdf|png)$/.test(name) ? null : 'utf8');
  function build(data, studies, failure) {
    if (data) omitStoryLinks(cwd);
    for (const [key, value] of Object.entries({ registry: data, studies })) {
      if (value !== undefined) writeFileSync(join(cwd, 'src/content', key + '.json'), JSON.stringify(value));
    }
    const result = spawnSync(process.execPath, ['scripts/build.mjs'], { cwd, encoding: 'utf8' });
    if (failure) {
      assert.equal(result.status, 1);
      assert.match(result.stderr, failure);
    } else assert.equal(result.status, 0, result.stderr);
  }
  function snapshot() {
    return Object.fromEntries(readdirSync(output, { recursive: true, withFileTypes: true })
      .filter(e => e.isFile()).map(e => {
        const name = join(e.parentPath, e.name).slice(output.length + 1);
        return [name.replaceAll('\\', '/'), read(name)];
      }));
  }
  return { cwd, build, read, snapshot, site: join(cwd, 'src/content/site.mjs') };
}

const study = { problem: 'Synthetic problem', design: 'Illustrative design',
  implementation: 'Synthetic implementation', tradeoffs: 'Synthetic trade-offs', limitations: 'Fixture only' };
const studies = { 'example-world': study };

test('public build is deterministic with unique metadata and working internal links', t => {
  const { build, read, snapshot } = sandbox(t);
  build();
  const files = snapshot();
  assert.deepEqual(Object.keys(files).filter(k => /\.(mjs|json)$/.test(k)).sort(), [...modules, sceneFile].sort());
  for (const w of JSON.parse(files[sceneFile]).worlds) {
    assert.equal(w.path, projectPath(w.slug));
    assert.ok(files[w.path.slice(1) + 'index.html']);
  }
  build();
  assert.deepEqual(snapshot(), files);
  const paths = ['/', '/projects/', '/about/', '/ai-engineering/', '/resume/', '/contact/',
    '/behind-the-build/', ...registry.projects.map(p => projectPath(p.slug))];
  const titles = new Set(), descriptions = new Set();
  for (const path of paths) {
    const html = read(path.slice(1) + 'index.html');
    titles.add(html.match(/<title>(.+)<\/title>/)[1]);
    descriptions.add(html.match(/name="description" content="([^"]+)"/)[1]);
    assert.ok(html.includes(`rel="canonical" href="https://theborkholder.com${path}"`));
    assert.ok(files['sitemap.xml'].includes(`<loc>https://theborkholder.com${path}</loc>`));
  }
  assert.equal(titles.size, paths.length);
  assert.equal(descriptions.size, paths.length);
  assert.doesNotMatch(files['sitemap.xml'], /404|\.pdf/);
  assert.match(files['404.html'], /Page not found/);
  for (const [name, html] of Object.entries(files)) {
    if (!name.endsWith('.html')) continue;
    if (name === '404.html') assert.match(html, /noindex,nofollow/);
    else assert.doesNotMatch(html, /noindex/);
    const entry = '<script type="module" src="/observatory/entry.mjs"></script>';
    if (name === 'index.html') assert.ok(html.includes(entry));
    assert.doesNotMatch(name === 'index.html' ? html.replace(entry, '') : html, /<script|Fictitious registry/i);
    for (const [, url] of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
      if (url === '#main' || url === '#work') assert.ok(html.includes('id="' + url.slice(1) + '"'));
      else if (!url.startsWith('https://')) assert.ok(files[url.slice(1) + (url.endsWith('/') ? 'index.html' : '')], url);
    }
  }
});

test('synthetic worlds join by ID, survive reorder and disappear on empty rebuild', t => {
  const { build, read, snapshot } = sandbox(t);
  const data = structuredClone(fixture);
  data.projects.push({ ...data.projects[0], id: 'second', slug: 'stable', title: 'Synthetic second',
    category: 'ai-engineering', featured: true });
  let first;
  for (let i = 0; i < 2; i++) {
    build(data, { ...studies, second: { ...study, problem: 'Second synthetic problem' } });
    for (const file of ['index.html', 'projects/index.html', 'ai-engineering/index.html']) {
      assert.match(read(file), /href="\/projects\/stable\/"/);
    }
    assert.match(read('projects/index.html'), /href="\/projects\/example-world\/"/);
    assert.match(read('projects/stable/index.html'), /Second synthetic problem/);
    assert.match(read('projects/stable/index.html'), /Illustrative \(not an actual outcome\)[\s\S]*fixture v1/);
    first ??= read(sceneFile);
    assert.equal(read(sceneFile), first);
    data.projects.reverse();
  }
  build({ schemaVersion: 1, projects: [] }, {});
  assert.deepEqual(JSON.parse(read(sceneFile)), { schemaVersion: 1, worlds: [] });
  assert.match(read('projects/index.html'), /No project case studies/);
  assert.equal(Object.keys(snapshot()).filter(k => k.startsWith('projects/')).length, 1);
});

test('reviewed query links are escaped once and a different query remains unreviewed', t => {
  const { build, read, site } = sandbox(t);
  const data = structuredClone(fixture);
  const href = 'https://example.org/article?id=1&view=full';
  writeFileSync(site, `\ndestinations['Synthetic article'] = ${JSON.stringify(href)};\n`, { flag: 'a' });
  const p = data.projects[0];
  p.links[0].href = p.evidence[0].source = href;
  build(data, studies);
  const html = read('projects/example-world/index.html');
  assert.equal(html.split('href="https://example.org/article?id=1&amp;view=full"').length - 1, 2);
  assert.ok(!html.includes(href));
  p.links[0].href = href + '&extra=1';
  build(data, studies, /Unreviewed destination/);
});

test('identical project metadata stays distinct and stable across registry order', t => {
  const { build, read } = sandbox(t);
  const data = structuredClone(fixture);
  data.projects.push({ ...data.projects[0], id: 'second', slug: 'second' });
  function metadata() {
    build(data, { ...studies, second: study });
    return ['example-world', 'second'].map(slug => {
      const html = read(`projects/${slug}/index.html`);
      return [html.match(/<title>(.+)<\/title>/)[1], html.match(/name="description" content="([^"]+)"/)[1]];
    });
  }
  const pair = metadata();
  assert.notEqual(pair[0][0], pair[1][0]);
  assert.notEqual(pair[0][1], pair[1][1]);
  data.projects.reverse();
  assert.deepEqual(metadata(), pair);
});

test('plain text escaped in attributes, headings, links, evidence and studies', t => {
  const { build, read } = sandbox(t);
  const data = structuredClone(fixture);
  const p = data.projects[0];
  const attack = `"><script>&'`;
  p.title = p.summary = p.links[0].label = p.evidence[0].claim = attack;
  build(data, { [p.id]: { ...study, design: attack } });
  const html = read('projects/example-world/index.html');
  assert.doesNotMatch(html, /<script>/);
  assert.equal(html.split('&quot;&gt;&lt;script&gt;&amp;&#39;').length - 1, 11);
});

test('invalid input fails before replacing a successful build', t => {
  const { build, snapshot } = sandbox(t);
  build();
  const before = snapshot();
  build(fixture, {}, /Missing or invalid study/);
  build(fixture, { other: study }, /Unmatched study/);
  build(fixture, { 'example-world': { ...study, problem: [] } }, /Invalid study/);
  const p = fixture.projects[0];
  build({ schemaVersion: 1, projects: [p, p] }, studies, /unique/);
  for (const [patch, error] of [
    [{ slug: '../escape' }, /kebab/], [{ slug: 'con' }, /Unsafe path/],
    [{ privateNotes: 'synthetic' }, /unknown/],
    [{ evidence: [{ ...p.evidence[0], source: 'https://example.org/' }] }, /Unreviewed/],
    ...['//example.org', 'javascript:alert(1)', 'https://example.org/', '/missing/', '/../secret', '/%2e/']
      .map(href => [{ links: [{ ...p.links[0], href }] }, /safe relative|Unreviewed|Broken link/])
  ]) build({ schemaVersion: 1, projects: [{ ...p, ...patch }] }, studies, error);
  assert.deepEqual(snapshot(), before);
});

test('invalid professional links and PDF sources cannot replace valid output', t => {
  const { cwd, build, snapshot } = sandbox(t);
  build();
  const before = snapshot();
  const file = join(cwd, reviewedResume.sourcePath);
  const good = readFileSync(file);
  assert.equal(Object.keys(before).length, 25);
  assert.deepEqual(before[reviewedResume.outputPath], good);
  const pageFile = join(cwd, 'src/content/professional.json');
  const original = readFileSync(pageFile);
  const content = JSON.parse(original);
  content.pages['/resume/'].actions[0].href = '/other.pdf';
  writeFileSync(pageFile, JSON.stringify(content));
  build(undefined, undefined, /Invalid professional/);
  writeFileSync(pageFile, original);
  const reject = () => {
    build(undefined, undefined, /resume|Resume/);
    assert.deepEqual(snapshot(), before);
  };
  const changed = Buffer.from(good);
  changed[100] ^= 1;
  for (const bytes of [changed, Buffer.alloc(good.length), Buffer.concat([good, Buffer.of(0)])]) {
    writeFileSync(file, bytes);
    reject();
  }
  rmSync(file);
  reject();
  mkdirSync(file);
  reject();
  rmSync(file, { recursive: true });
  writeFileSync(file, good);
  const alias = join(cwd, 'alias');
  linkSync(file, alias);
  reject();
  rmSync(alias);
  const parent = join(cwd, 'public/resume');
  renameSync(parent, alias);
  symlinkSync(alias, parent, 'junction');
  reject();
});

test('pending approval excludes the asset from build and verification', t => {
  const { cwd, build, read, snapshot } = sandbox(t);
  const config = join(cwd, 'src/content/resume.mjs');
  const source = readFileSync(config, 'utf8');
  build();
  const before = snapshot();
  writeFileSync(config, source.replace('= reviewedResume;', '= { ...reviewedResume, href: "/other.pdf" };'));
  build(undefined, undefined, /Invalid resume approval/);
  writeFileSync(config, source.replace('= reviewedResume;', '= null;'));
  build(undefined, undefined, /Unexpected or invalid resume file/);
  assert.deepEqual(snapshot(), before);
  rmSync(join(cwd, reviewedResume.sourcePath));
  build();
  assert.equal(Object.keys(snapshot()).length, 24);
  assert.doesNotMatch(read('resume/index.html'), /download=|\.pdf/);
  assert.ok(read('resume/index.html').includes(pendingText));
  const result = spawnSync(process.execPath, ['--input-type=module', '-e', `
    import { files } from './scripts/candidate.mjs';
    import { pack, verify, paths } from './scripts/artifact.mjs';
    const commit = 'b'.repeat(40);
    const hash = pack('dist', 'review', files, { commit });
    if (paths.some(p => p.endsWith('.pdf')) || verify('review', commit, hash).size !== 24) process.exit(1);
  `], { cwd, encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);
});

test('share card approval is checked before replacing output', t => {
  const { cwd, build, snapshot } = sandbox(t);
  build();
  const before = snapshot();
  const file = join(cwd, 'public/observatory.png');
  for (const offset of [0, 16, 20, 2000]) {
    const changed = Buffer.from(before['observatory.png']);
    changed[offset] ^= 1;
    writeFileSync(file, changed);
    build(undefined, undefined, /share image/);
  }
  writeFileSync(file, Buffer.alloc(256001));
  build(undefined, undefined, /share image/);
  rmSync(file);
  build(undefined, undefined, /ENOENT/);
  assert.deepEqual(snapshot(), before);
});
