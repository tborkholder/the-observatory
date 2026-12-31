import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { lstatSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, isAbsolute, join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { root, sha256 } from './artifact.mjs';
import { checkArchive, checkGitHub, checkPackage, parseRecord } from './provenance.mjs';

const [mode, recordPath, archive, checkout, network, ...extra] = process.argv.slice(2);
if (!['plan', 'verify', 'rehearse'].includes(mode) || !['github', 'offline'].includes(network) || extra.length) {
  throw Error('Use Deploy-Observatory.ps1 with local inputs only');
}

const env = { ...process.env, GIT_OPTIONAL_LOCKS: '0', GIT_NO_REPLACE_OBJECTS: '1', GIT_NO_LAZY_FETCH: '1' };
const git = (cwd, ...args) => execFileSync('git', ['-c', 'core.fsmonitor=false', ...args],
  { cwd, env, encoding: 'utf8', stdio: 'pipe' }).trim();

function local(path, directory = false) {
  if (!isAbsolute(path) || /[\r\n]|^[\\/]{2}|(?:^|[\\/])\.\.([\\/]|$)/.test(path) ||
      (process.platform === 'win32' && !/^[a-z]:[\\/][^:]+$/i.test(path))) throw Error('Use absolute local paths');
  for (let p = resolve(path); dirname(p) !== p; p = dirname(p)) {
    const stat = lstatSync(p);
    if (stat.isSymbolicLink() || (directory || p !== resolve(path) ? !stat.isDirectory() :
      !stat.isFile() || stat.nlink !== 1)) throw Error('Unsafe local input');
  }
}

function clean(path) {
  local(path, true);
  if (git(path, 'rev-parse', '--show-prefix') || git(path, 'status', '--porcelain', '--untracked-files=all')) {
    throw Error('Expected clean repository root');
  }
  return git(path, 'rev-parse', 'HEAD');
}

function matching(record) {
  if (clean(checkout) !== record.commit || resolve(checkout) === resolve(root) ||
      git(checkout, 'rev-parse', '--abbrev-ref', 'HEAD') !== 'HEAD') throw Error('Use separate detached candidate');
  // Never select executable code from an operator-supplied revision outside reviewed main history.
  git(root, 'merge-base', '--is-ancestor', record.commit, 'HEAD');
  // A clean status alone can hide assume-unchanged or skip-worktree files.
  // Compare candidate code against the trusted tooling repository's Git objects.
  const entries = git(root, 'ls-tree', '-r', record.commit, '--', 'scripts', 'src').split('\n');
  for (const entry of entries) {
    const [, blob, name] = /^100644 blob ([a-f0-9]{40})\t([a-zA-Z0-9_./-]+)$/.exec(entry) ?? [];
    if (!name) throw Error('Unexpected checkout entry');
    const path = join(checkout, name);
    local(path);
    const bytes = Buffer.from(readFileSync(path, 'utf8').replaceAll('\r\n', '\n'));
    const id = createHash('sha1').update('blob ' + bytes.length + '\0').update(bytes).digest('hex');
    if (id !== blob) throw Error('Checkout files differ from reviewed revision');
  }
  const workflow = '.github/workflows/ci.yml';
  if (git(root, 'rev-parse', record.commit + ':' + workflow) !== git(root, 'rev-parse', 'HEAD:' + workflow)) {
    throw Error('Workflow changed. Review before use.');
  }
}

function linux(scratch, folder, r, tool) {
  if (process.platform !== 'win32') throw Error('Requires Windows with Ubuntu-24.04 WSL');
  const cache = join(process.env.LOCALAPPDATA, 'ObservatoryLab');
  for (const name of ['node.tar.xz', 'caddy.tar.gz']) local(join(cache, name));
  const tar = join(scratch, 'tools.tar');
  git(root, 'archive', '--format=tar', '--output=' + tar, tool, 'scripts', 'src', 'public', 'tests/linux', 'docs/operations/caddy');
  const mounted = path => {
    if (!/^[a-z]:\\/i.test(path)) throw Error('Expected local drive');
    return '/mnt/' + path[0].toLowerCase() + path.slice(2).replaceAll('\\', '/');
  };
  const input = readFileSync(join(root, 'scripts/lab.sh'), 'utf8').replaceAll('\r\n', '\n');
  let output;
  try {
    output = execFileSync('wsl.exe', ['--distribution', 'Ubuntu-24.04', '--exec', '/bin/bash',
      '-s', '--', mounted(cache), mounted(tar), sha256(readFileSync(tar)), mounted(folder),
      r.commit, r.manifestSha256], { input, encoding: 'utf8', stdio: 'pipe', timeout: 180000 });
  } catch (error) {
    capture(error.stdout ?? '');
    throw error;
  }
  capture(output);
  return output.trim().split('\n');
}

function capture(output) {
  for (const line of output.split('\n').filter(value => value.startsWith('LAB '))) {
    const { action, status, pointer } = JSON.parse(line.slice(4));
    evidence.events.push({ action, status, pointer });
    if (action === 'recovery') evidence.recovery = status;
    if (action === 'backupRestore') evidence.recovery = 'passed';
    if (action === 'publicPolicy') evidence.health = status;
  }
}

const gates = ['operator log and digest review', 'human accessibility', 'provider and host security',
  'off-host restore', 'origin, DNS and TLS', 'owner approval and rollback window'];
const evidence = { mode, started: new Date().toISOString(), gates, live: 'unavailable',
  operator: 'unconfirmed', events: [], actions: Object.fromEntries(['tooling', 'inputs', 'checkout', 'github', 'archive', 'extraction',
    'manifestAndBytes', 'lab'].map(key => [key, 'not run'])), health: 'not run', recovery: 'not run' };
async function step(name, fn) {
  evidence.actions[name] = 'failed';
  const value = await fn();
  evidence.actions[name] = 'passed';
  return value;
}

async function run(scratch) {
  evidence.tool = await step('tooling', () => clean(root));
  const r = await step('inputs', () => {
    local(recordPath);
    local(archive);
    if (lstatSync(recordPath).size > 16384 || lstatSync(archive).size > 40 * 1024 ** 2) throw Error('Input too large');
    return parseRecord(readFileSync(recordPath, 'utf8'));
  });
  evidence.operator = r;
  await step('checkout', () => matching(r));
  console.log('Main candidate', r.commit, 'run', r.run, 'artifact', r.artifactId);
  console.log('Plan: verify ZIP and manifest, withdraw failed first activation, install synthetic A,',
    'switch to candidate B, roll back to A on failure, restart and restore backup in disposable Linux.');
  console.log('No live execution. Manual gates:', gates.join(', '));
  if (mode === 'plan' || network === 'offline') {
    console.log('GitHub provenance unconfirmed. Inputs are operator assertions.');
    evidence.actions.github = 'not run';
  } else {
    evidence.github = await step('github', () => checkGitHub(r));
    console.log('GitHub run, job, main and artifact association passed. Review checkout log and digests manually.');
  }
  if (mode === 'plan') return;

  const copy = join(scratch, 'candidate.zip');
  await step('archive', () => {
    const bytes = readFileSync(archive);
    checkArchive(bytes, r);
    writeFileSync(copy, bytes, { flag: 'wx' });
    checkArchive(readFileSync(copy), r);
  });
  const folder = await step('extraction', () => {
    matching(r);
    const result = execFileSync('pwsh', ['-NoProfile', '-NonInteractive', '-File',
      join(checkout, 'scripts/Expand-Review.ps1'), '-Archive', copy, '-ManifestHash', r.manifestSha256],
    { cwd: checkout, encoding: 'utf8', stdio: 'pipe', env: { ...env, TEMP: scratch, TMP: scratch, TMPDIR: scratch } });
    const folder = result.trim().split('\n').at(-1);
    if (dirname(folder) !== scratch) throw Error('Unexpected extraction path');
    return folder;
  });
  evidence.files = await step('manifestAndBytes', () => checkPackage(folder, r));
  console.log('Verified ZIP, manifest, main identity and', evidence.files, 'files.');
  if (mode === 'rehearse') {
    await step('lab', () => {
      checkPackage(folder, r);
      if (clean(root) !== evidence.tool) throw Error('Tooling changed');
      const lines = linux(scratch, folder, r, evidence.tool);
      for (const message of ['Linux transaction tests passed',
        'Withdrawal, A, rejected inputs, induced smoke failure, rollback A and B passed',
        'Restart, backup restore and loopback production header policy passed']) {
        if (!lines.includes(message)) throw Error('Incomplete lab');
        console.log(message);
      }
      evidence.health = 'passed';
      evidence.recovery = 'passed';
    });
  } else evidence.actions.lab = 'not run';
}

let directory, scratch;
try {
  if (mode !== 'plan') {
    local(tmpdir(), true);
    for (let p = resolve(tmpdir()); dirname(p) !== p; p = dirname(p)) {
      if (lstatSync(join(p, '.git'), { throwIfNoEntry: false })) throw Error('Keep temporary evidence outside Git');
    }
    directory = mkdtempSync(join(tmpdir(), 'observatory-evidence-'));
    scratch = mkdtempSync(join(directory, 'work-'));
  }
  await run(scratch);
  evidence.result = 'passed';
} catch (error) {
  const failed = Object.keys(evidence.actions).find(key => evidence.actions[key] === 'failed') ?? 'scratch';
  evidence.result = 'failed';
  console.error('Stopped at', failed, error.status != null ? 'child exit ' + error.status :
    error.code ?? (error instanceof SyntaxError ? 'invalid data' : error.message));
  if (failed === 'lab') {
    const last = evidence.events.at(-1);
    console.error('Last observed lab pointer:', last?.pointer ?? 'unknown');
    if (last?.action === 'recovery') console.error('Rollback failed. Manual recovery required.');
    if (evidence.events.length && evidence.health !== 'passed') evidence.health = 'incomplete';
    console.error('Stop. Inspect the lab journal, pointer and prior digest. Do not retry or clear a stale lock.');
  }
  process.exitCode = 1;
} finally {
  if (directory) {
    if (scratch) rmSync(scratch, { recursive: true });
    evidence.finished = new Date().toISOString();
    const file = join(directory, 'result.json');
    writeFileSync(file, JSON.stringify(evidence, null, 2) + '\n', { flag: 'wx', mode: 0o600 });
    console.log('Private evidence:', file);
  }
}
