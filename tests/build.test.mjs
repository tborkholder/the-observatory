import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import fixture from './fixtures/project-registry.json' with { type: 'json' };
import registry from '../src/content/registry.json' with { type: 'json' };
import { projectPath } from '../src/contracts/validate-registry.mjs';

function sandbox(t) {
  const cwd = mkdtempSync(join(tmpdir(), 'observatory-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  for (const dir of ['src', 'scripts']) cpSync(dir, join(cwd, dir), { recursive: true });
  const output = join(cwd, 'dist');
  const read = name => readFileSync(join(output, name), 'utf8');
  function build(data, studies, failure) {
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
  return { build, read, snapshot };
}

const study = { problem: 'Synthetic problem', design: 'Illustrative design',
  implementation: 'Synthetic implementation', tradeoffs: 'Synthetic trade-offs', limitations: 'Fixture only' };
const studies = { 'example-world': study };

test('public build is deterministic with unique metadata and working internal links', t => {
  const { build, read, snapshot } = sandbox(t);
  build();
  const files = snapshot();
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
  assert.doesNotMatch(files['sitemap.xml'], /404/);
  assert.match(files['404.html'], /Page not found/);
  for (const [name, html] of Object.entries(files)) {
    if (!name.endsWith('.html')) continue;
    assert.match(html, /noindex/);
    assert.doesNotMatch(html, /<script|Fictitious registry/);
    for (const [, url] of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
      if (url === '#main') assert.match(html, /id="main"/);
      else if (!url.startsWith('https://')) assert.ok(files[url.slice(1) + (url.endsWith('/') ? 'index.html' : '')], url);
    }
  }
});

test('synthetic worlds join by ID, survive reorder and disappear on empty rebuild', t => {
  const { build, read, snapshot } = sandbox(t);
  const data = structuredClone(fixture);
  data.projects.push({ ...data.projects[0], id: 'second', slug: 'stable', title: 'Synthetic second',
    category: 'ai-engineering', featured: true });
  for (let i = 0; i < 2; i++) {
    build(data, { ...studies, second: { ...study, problem: 'Second synthetic problem' } });
    for (const file of ['index.html', 'projects/index.html', 'ai-engineering/index.html']) {
      assert.match(read(file), /href="\/projects\/stable\/"/);
    }
    assert.match(read('projects/index.html'), /href="\/projects\/example-world\/"/);
    assert.match(read('projects/stable/index.html'), /Second synthetic problem/);
    assert.match(read('projects/stable/index.html'), /illustrative · fixture v1/);
    data.projects.reverse();
  }
  build({ schemaVersion: 1, projects: [] }, {});
  assert.match(read('projects/index.html'), /No project case studies/);
  assert.equal(Object.keys(snapshot()).filter(k => k.startsWith('projects/')).length, 1);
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
  assert.equal(html.split('&quot;&gt;&lt;script&gt;&amp;&#39;').length - 1, 7);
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
