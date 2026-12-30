import test from 'node:test';
import assert from 'node:assert/strict';
import registry from '../src/content/registry.json' with { type: 'json' };
import studies from '../src/content/studies.json' with { type: 'json' };
import copy from '../src/content/publicCopy.json' with { type: 'json' };
import { featured } from '../src/content/work.mjs';
import { destinations } from '../src/content/site.mjs';
import { projectPath } from '../src/contracts/validate-registry.mjs';
import { projectScene } from '../src/observatory/model.mjs';
import { render, escape } from '../src/pages/shell.mjs';
import { synthetic } from './worlds.mjs';

const { projects } = registry;
const pages = render(projects, studies);
const paths = html => [...html.matchAll(/href="(\/projects\/[a-z0-9-]+\/)"/g)].map(m => m[1]);

test('approved world identities, provenance, joins and shared route lists', () => {
  assert.deepEqual(projects.map(p => [p.id, p.slug, p.featured, p.evidence.map(e => e.basis)]), [
    ['observatory', 'the-observatory', true, [...Array(3).fill('public-source'), 'measurement']],
    ['galaxy-engine', 'galaxy-engine', true, Array(7).fill('public-source')],
    ['customer-dashboard', 'customer-dashboard', true, Array(3).fill('firsthand')]
  ]);
  assert.deepEqual(Object.keys(studies).sort(), projects.map(p => p.id).sort());
  const routes = projects.map(p => projectPath(p.slug));
  assert.deepEqual(paths(pages.get('/')), [...routes].reverse().flatMap(path => [path, path]));
  assert.deepEqual(paths(pages.get('/projects/')), routes);
  assert.deepEqual(paths(pages.get('/ai-engineering/')), routes.slice(0, 2));
  assert.deepEqual(projectScene(registry).worlds.map(w => w.path), routes);
  const behind = pages.get('/behind-the-build/');
  assert.deepEqual([...behind.matchAll(/href="(https:\/\/[^"]+)"/g)].map(m => m[1]).slice(1),
    [destinations['Source on GitHub'], ...Object.entries(destinations)
      .filter(([key]) => key.startsWith('Behind the Build — ')).map(([, href]) => href)]);
  for (const p of projects) {
    const html = pages.get(projectPath(p.slug));
    for (const value of [...p.tags, p.title, p.role, p.summary, ...Object.values(studies[p.id]),
      ...Object.values(copy.studyHeadings)]) assert.ok(html.includes(escape(value)), value);
    for (const e of p.evidence) {
      for (const value of [e.claim, e.versionOrDate, copy.evidenceLabels[e.basis]]) assert.ok(html.includes(escape(value)));
      if (e.source) assert.ok(html.includes(`href="${escape(e.source)}"`));
    }
    assert.equal(html.includes('class="links"'), Boolean(p.links.length));
    for (const l of p.links) assert.ok(html.includes(`href="${escape(l.href)}">${escape(l.label)}</a>`));
  }
});

test('integrated category takes precedence, exact tag matching and empty states survive reorder', () => {
  const { registry: { projects: items }, studies: stories } = synthetic(3);
  items[0].category = 'ai-engineering';
  items[0].tags = items[1].tags = ['AI-assisted development'];
  items[2].tags = ['AI-Assisted development'];
  for (const order of [items, [...items].reverse()]) {
    const html = render(order, stories).get('/ai-engineering/');
    const [assisted, integrated] = html.split(copy.aiEngineering.integratedHeading);
    assert.deepEqual(paths(assisted), [projectPath(items[1].slug)]);
    assert.deepEqual(paths(integrated), [projectPath(items[0].slug)]);
  }
  const empty = render([], {}).get('/ai-engineering/');
  for (const text of [copy.aiEngineering.assistedEmpty, copy.aiEngineering.integratedEmpty]) assert.ok(empty.includes(text));
});

test('optional evidence and actions disappear and shared labels stay plain text', () => {
  const { registry: { projects: [p] }, studies: stories } = synthetic(1);
  p.evidence = [];
  p.links = [];
  const page = () => render([p], stories).get(projectPath(p.slug));
  assert.doesNotMatch(page(), /class="evidence"|class="links"|<h2>Evidence/);
  const text = '<em>"test" & example</em>';
  p.tags = [text];
  p.evidence = [{ claim: text, basis: 'illustrative', versionOrDate: text }];
  p.links = [{ label: text, kind: 'article', href: '/about/' }];
  assert.equal(page().split(escape(text)).length - 1, 4);
  assert.ok(!page().includes(text));
});

test('editorial ranking tolerates new and missing IDs without changing the source', () => {
  const extra = ['new-b','new-a'].map(id => ({ id, featured: true }));
  const source = [...projects, ...extra];
  const ids = list => featured(list).map(p => p.id);
  assert.deepEqual(ids(source), ['customer-dashboard','galaxy-engine','observatory','new-a','new-b']);
  assert.deepEqual(ids([...source].reverse()), ids(source));
  assert.deepEqual(ids([{...projects[2], featured:false}, projects[0]]), ['observatory']);
  assert.deepEqual(ids([]), []);
  assert.throws(() => featured(source, ['x','x']));
  assert.throws(() => featured(source, ['bad id']));
});
