import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { validateRegistry, projectPath } from '../src/contracts/validate-registry.mjs';

const fixture = JSON.parse(fs.readFileSync(new URL('./fixtures/project-registry.json', import.meta.url), 'utf8'));
const fresh = () => structuredClone(fixture);
const invalid = (mutate, pattern) => {
  const r = fresh(); mutate(r); const errors = validateRegistry(r);
  assert.ok(errors.some(e => pattern.test(e)), errors.join('\n'));
};

test('valid fictitious registry is accepted', () => assert.deepEqual(validateRegistry(fresh()), []));
test('empty public catalog is permitted', () => assert.deepEqual(validateRegistry({schemaVersion:1,projects:[]}), []));
test('reject incompatible versions', () => invalid(r => r.schemaVersion = 2, /schemaVersion/));
test('reject duplicate IDs and slugs', () => {
  const r = fresh(); r.projects.push(structuredClone(r.projects[0]));
  assert.ok(validateRegistry(r).some(e => e.includes('.id must be unique')));
  assert.ok(validateRegistry(r).some(e => e.includes('.slug must be unique')));
});
test('reject unknown fields and missing role', () => {
  invalid(r => r.projects[0].privateNotes = 'not public', /unknown/);
  invalid(r => delete r.projects[0].role, /role is required/);
});
test('reject invalid presentation values', () => {
  invalid(r => r.projects[0].visual.seed = -1, /seed/);
  invalid(r => r.projects[0].visual.palette[0] = 'blue', /hex color/);
  invalid(r => r.projects[0].visual.scale = 5, /scale/);
  invalid(r => r.projects[0].visual.orbitGroup = 0, /orbitGroup/);
});
test('reject invalid category and lifecycle', () => {
  invalid(r => r.projects[0].category = 'unknown', /category/);
  invalid(r => r.projects[0].status = 'live-ish', /status/);
});
test('evidence must distinguish basis and version or date', () => {
  invalid(r => r.projects[0].evidence[0].basis = 'guessed', /basis/);
  invalid(r => delete r.projects[0].evidence[0].versionOrDate, /versionOrDate/);
});
test('reject unsafe URLs and allow verified-shape HTTPS URLs', () => {
  for (const href of ['javascript:alert(1)','http://example.com','//example.com','/\\example.com','/%2fexample.com',' https://example.com','https://person:password@example.com','https://']) {
    invalid(r => r.projects[0].links[0].href = href, /href/);
  }
  const r = fresh(); r.projects[0].links[0].href = 'https://example.com/project';
  assert.deepEqual(validateRegistry(r), []);
  invalid(r => r.projects[0].evidence[0].source = '/private-notes', /source/);
});
test('stable project route is derived only from valid slugs', () => {
  assert.equal(projectPath('example-world'), '/projects/example-world/');
  assert.throws(() => projectPath('../secret'), TypeError);
  assert.throws(() => projectPath(''), TypeError);
});
test('schema required keys match the valid fixture and schema version', () => {
  const schema = JSON.parse(fs.readFileSync(new URL('../src/contracts/project-registry.schema.json', import.meta.url), 'utf8'));
  assert.equal(schema.properties.schemaVersion.const, fixture.schemaVersion);
  assert.deepEqual([...schema.required].sort(), Object.keys(fixture).sort());
  assert.deepEqual([...schema.$defs.project.required].sort(), Object.keys(fixture.projects[0]).sort());
});
test('repository has foundation decisions and collaboration rules', () => {
  for (const p of ['README.md','docs/CONSTITUTION.md','docs/architecture/ARCHITECTURE.md','docs/specifications/PROJECT_REGISTRY.md','docs/milestones/ROADMAP.md','AGENTS.md','AI_COLLABORATION.md','CONTENT_RIGHTS.md','LICENSE','CONTRIBUTING.md','.github/workflows/ci.yml']) {
    assert.ok(fs.readFileSync(new URL('../' + p, import.meta.url)).length > 0, p);
  }
});
