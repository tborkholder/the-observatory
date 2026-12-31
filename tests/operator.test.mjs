import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { readFileSync, mkdtempSync, rmSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { checkArchive, checkGitHub, checkPackage, parseRecord } from '../scripts/provenance.mjs';
import { pack, sha256 } from '../scripts/artifact.mjs';
import { files } from '../scripts/candidate.mjs';
import { smoke } from '../scripts/smoke.mjs';
import { preview } from '../scripts/preview-server.mjs';

const text = readFileSync('docs/operations/example-main.json', 'utf8');
const record = parseRecord(text);

test('only explicit main evidence, exact fields and unambiguous strings', () => {
  for (const change of [{ version: '1' }, { repository: 'fork' }, { event: 'pull_request' }, { ref: 'main' },
    { commit: 'HEAD' }, { name: 'latest' }, { run: '01' }, { job: 102 }, { job: '9'.repeat(17) },
    { artifactId: '103; exit' }, { evidence: 'https://other.invalid/' }, { host: 'localhost' },
    { archiveSha256: undefined }, { manifestSha256: null }]) {
    assert.throws(() => parseRecord(JSON.stringify({ ...record, ...change })));
  }
  assert.throws(() => parseRecord(text.replace('{', '{"job":"102",')));
  const bytes = Buffer.from('fixture');
  checkArchive(bytes, { archiveSha256: sha256(bytes) });
  assert.throws(() => checkArchive(bytes, record), /Archive/);
});

test('offline GitHub fixtures require a successful associated run, job, workflow, artifact and current main', async () => {
  const success = { status: 'completed', conclusion: 'success' };
  const shared = { head_branch: 'main', head_sha: record.commit };
  const run = { id: 101, ...shared, ...success, repository: { full_name: record.repository },
    event: 'push', run_attempt: 1, path: '.github/workflows/ci.yml', name: 'Static shell checks' };
  const job = { ...success, head_sha: record.commit, run_id: 101, run_attempt: 1, id: 102, name: 'verify',
    steps: ['Verify and package tested checkout', 'Upload public-safe review files'].map(name => ({ ...success, name })) };
  const artifact = { id: 103, name: record.name, workflow_run: run, digest: 'sha256:' + record.archiveSha256 };
  const main = { object: { sha: record.commit } };
  const probe = (...changes) => {
    const results = [run, job, artifact, main].map((item, i) => ({ ...item, ...changes[i] }));
    return checkGitHub(record, async () => Response.json(results.shift()));
  };
  await probe();
  for (const changes of [[{ event: 'pull_request' }], [{ path: 'other' }], [{ conclusion: 'failure' }],
    [{ head_sha: 'other' }], [{}, { run_attempt: 2 }], [{}, { steps: [] }], [{}, { id: 104 }],
    [{}, {}, { digest: 'other' }], [{}, {}, { workflow_run: { id: 102 } }], [{}, {}, {}, { object: {} }]]) {
    await assert.rejects(probe(...changes));
  }
});

test('even a digest-correct PR, local package or different run cannot qualify', t => {
  const base = mkdtempSync(join(tmpdir(), 'main evidence! '));
  t.after(() => rmSync(base, { recursive: true }));
  const dist = join(base, 'dist');
  for (const [path, data] of files) {
    mkdirSync(dirname(join(dist, path)), { recursive: true });
    writeFileSync(join(dist, path), data);
  }
  for (const [name, run, pr] of [['main', '101', null], ['wrong', '100', null], ['local', null, null], ['pr', '101', '9']]) {
    const folder = join(base, name);
    const manifestSha256 = pack(dist, folder, files, { commit: record.commit, run, pr });
    const check = () => checkPackage(folder, { ...record, manifestSha256 });
    if (name === 'main') assert.equal(check(), files.size);
    else assert.throws(check, /main run/);
  }
});

test('health refuses nonlocal targets and detects a missing CSP without dumping bodies', async t => {
  for (const bad of ['http://localhost:80', 'http://127.0.0.1:80/path', 'https://127.0.0.1:80']) {
    await assert.rejects(smoke(bad, files));
  }
  const server = preview(files);
  server.prependListener('request', (_, res) => {
    const write = res.writeHead;
    res.writeHead = function (status, headers) {
      delete headers['Content-Security-Policy'];
      return write.call(this, status, headers);
    };
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => server.close());
  await assert.rejects(smoke('http://127.0.0.1:' + server.address().port, files), /GET .* Content-Security-Policy/);
});
