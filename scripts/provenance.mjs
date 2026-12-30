import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { sha256, verify } from './artifact.mjs';

const repository = 'tborkholder/the-observatory';
const fields = ['version', 'repository', 'event', 'ref', 'commit', 'run', 'job', 'artifactId',
  'name', 'archiveSha256', 'manifestSha256', 'evidence'];

export function parseRecord(text) {
  const r = JSON.parse(text);
  // Flat scalars only. Count separators outside strings before accepting JSON's last-key-wins result.
  const separators = text.replace(/"(?:[^"\\]|\\.)*"/g, '').split(':').length - 1;
  if (separators !== fields.length || r?.version !== 1 ||
      !fields.slice(1).every(k => Object.hasOwn(r, k) && typeof r[k] === 'string') ||
      r.repository !== repository || r.event !== 'push' || r.ref !== 'refs/heads/main' ||
      !/^[a-f0-9]{40}$/.test(r.commit) || r.name !== 'observatory-' + r.commit ||
      ![r.run, r.job, r.artifactId].every(id => /^[1-9]\d{0,15}$/.test(id) && Number.isSafeInteger(Number(id))) ||
      ![r.archiveSha256, r.manifestSha256].every(hash => /^[a-f0-9]{64}$/.test(hash)) ||
      r.evidence !== 'https://github.com/' + repository + '/actions/runs/' + r.run + '/job/' + r.job) {
    throw Error('Invalid main evidence record');
  }
  return r;
}

export function checkArchive(bytes, record) {
  if (sha256(bytes) !== record.archiveSha256) throw Error('Archive SHA-256 mismatch');
}

export function checkPackage(folder, record) {
  const files = verify(folder, record.commit, record.manifestSha256);
  const bytes = readFileSync(join(folder, 'manifest.json'));
  const { run, pr } = JSON.parse(bytes);
  if (sha256(bytes) !== record.manifestSha256 || run !== record.run || pr !== null) {
    throw Error('Expected exact main run and null PR');
  }
  return files.size;
}

export async function checkGitHub(r, request = fetch) {
  async function read(path) {
    const response = await request('https://api.github.com/repos/' + repository + '/' + path,
      { redirect: 'error', signal: AbortSignal.timeout(15000) });
    if (!response.ok) throw Error('GitHub evidence unavailable. Use Offline only for unconfirmed checks.');
    return response.json();
  }
  const [run, job, artifact, main] = await Promise.all([
    read('actions/runs/' + r.run), read('actions/jobs/' + r.job),
    read('actions/artifacts/' + r.artifactId), read('git/ref/heads/main')
  ]);
  const succeeded = x => x.status === 'completed' && x.conclusion === 'success';
  if (run.id !== Number(r.run) || run.repository.full_name !== repository ||
      run.event !== r.event || run.head_branch !== 'main' || run.head_sha !== r.commit ||
      run.path !== '.github/workflows/ci.yml' || run.name !== 'Static shell checks' || !succeeded(run) ||
      job.id !== Number(r.job) || job.run_id !== run.id || job.run_attempt !== run.run_attempt ||
      job.head_sha !== r.commit || job.name !== 'verify' || !succeeded(job) ||
      !['Verify and package tested checkout', 'Upload public-safe review files'].every(name =>
        job.steps.some(step => step.name === name && succeeded(step))) ||
      artifact.id !== Number(r.artifactId) || artifact.name !== r.name ||
      artifact.workflow_run.id !== run.id || artifact.workflow_run.head_sha !== r.commit ||
      artifact.workflow_run.head_branch !== 'main' || artifact.digest !== 'sha256:' + r.archiveSha256) {
    throw Error('GitHub run, job or artifact mismatch');
  }
  if (main.object.sha !== r.commit) throw Error('Main moved. Stop for candidate review.');
  return { run: r.run, job: r.job, artifactId: r.artifactId, expired: artifact.expired };
}
