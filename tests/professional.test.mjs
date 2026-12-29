import test from 'node:test';
import assert from 'node:assert/strict';
import { pages, aiEngineeringAdditionalAction as ai } from '../src/content/site.mjs';
import { validatePages } from '../src/contracts/validate-pages.mjs';
import { routes, files } from '../scripts/candidate.mjs';
import { sha256 } from '../scripts/artifact.mjs';
import { reviewedResume as pdf, pendingText } from '../src/content/resume.mjs';
import { render, escape } from '../src/pages/shell.mjs';

test('professional page contracts reject malformed fields, destinations and actions', () => {
  const check = (pages, action = ai) => validatePages(pages, action, routes);
  check(pages);
  assert.throws(() => check(pages, { ...ai, href: '/contact/' }));
  for (const mutate of [
    p => delete p['/about/'], p => p['/other/'] = {},
    (p, r) => r.extra = true, (p, r) => r.title = '', (p, r) => r.intro = ' ',
    (p, r) => r.description = [], (p, r) => r.actions.shift(),
    (p, r) => r.actions[0].kind = 'primary', (p, r) => r.actions[0].href = '/other.pdf',
    (p, r) => r.actions[1].kind = 'download', (p, r) => r.actions[1].label = '<b>HTML</b>',
    (p, r) => r.sections[0].items = ['[link](url)'], (p, r) => r.sections[0].heading = '',
    (p, r) => r.sections[0].items = [], (p, r) => r.sections[0].html = '',
    (p, r) => r.sections[0].links = {}, (p, r) => r.actions[1].style = '',
    (p, r, links) => links.pop(), (p, r, links) => links.push(links[0]), (p, r, links) => links[0].label = 'Unrelated',
    ...['javascript:alert(1)', '//example.org', '/projects/unknown/', 'https://example.org/', '../', pdf.href]
      .map(url => (p, r) => r.actions[1].href = url)
  ]) {
    const copy = structuredClone(pages);
    mutate(copy, copy['/resume/'], copy['/behind-the-build/'].sections[0].links);
    assert.throws(() => check(copy), /professional/, String(mutate));
  }
});

test('approved bytes are pinned and ordinary action labels stay escaped', () => {
  assert.equal(files.get(pdf.outputPath).length, 46934);
  assert.equal(sha256(files.get(pdf.outputPath)), 'ed4268bea1cce4c53a4899d6498daf25ec2257599c565e27d31b39c4a7ce8eae');
  assert.ok(!files.get('resume/index.html').includes(pendingText));
  const action = pages['/about/'].actions[0];
  const original = action.label;
  try {
    action.label = 'Read "A" & B';
    validatePages(pages, ai, routes);
    assert.ok(render([], {}).get('/about/').includes(escape(action.label)));
  } finally {
    action.label = original;
  }
});
