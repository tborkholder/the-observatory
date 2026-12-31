// No caller-supplied destination. All writes live under a new unprivileged Linux lab.
import { chmodSync, cpSync, readFileSync, lstatSync, mkdirSync, mkdtempSync, readdirSync, readlinkSync,
  renameSync, rmdirSync, statfsSync, symlinkSync, unlinkSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { verify } from './artifact.mjs';

function trusted(path, frozen = false) {
  const stat = lstatSync(path);
  if (stat.uid !== process.getuid() || (stat.mode & (frozen ? 0o222 : 0o022)) ||
      !(stat.isDirectory() || (stat.isFile() && stat.nlink === 1))) throw Error('Unsafe lab entry');
  return stat;
}

function tree(path, frozen) {
  if (trusted(path, frozen).isDirectory()) {
    for (const name of readdirSync(path)) tree(join(path, name), frozen);
  }
}

export function source(input, id, hash) {
  if (process.platform !== 'linux' || !process.getuid()) throw Error('Requires unprivileged Linux');
  if (input !== resolve(input)) throw Error('Expected absolute canonical input');
  for (let dir = dirname(input); ; dir = dirname(dir)) {
    const s = lstatSync(dir);
    if (!s.isDirectory() || ![0, process.getuid()].includes(s.uid) ||
        ((s.mode & 0o022) && !(s.uid === 0 && (s.mode & 0o1000)))) throw Error('Unsafe parent');
    if (dir === '/') break;
  }
  // ext, tmpfs, XFS, Btrfs and overlay. Reject Windows mounts and unknown semantics.
  if (![0xef53, 0x01021994, 0x58465342, 0x9123683e, 0x794c7630].includes(statfsSync(input).type)) {
    throw Error('Use a native Linux filesystem');
  }
  const data = verify(input, id, hash);
  tree(input, false);
  return data;
}

function freeze(path) {
  const directory = trusted(path).isDirectory();
  if (directory) for (const name of readdirSync(path)) freeze(join(path, name));
  chmodSync(path, directory ? 0o555 : 0o444);
}

export function laboratory() {
  if (process.platform !== 'linux' || !process.getuid()) throw Error('Requires unprivileged Linux');
  const tmp = lstatSync('/tmp');
  if (!tmp.isDirectory() || tmp.uid || !(tmp.mode & 0o1000)) throw Error('Unsafe temporary directory');
  const lab = mkdtempSync('/tmp/observatory-lab-');
  const current = join(lab, 'current');
  const lock = join(lab, 'transaction');
  const releases = new Set();
  function base() {
    if ((trusted(lab).mode & 0o777) !== 0o700) throw Error('Expected private root');
  }
  function install(input, id, hash, label) {
    base();
    if (!/^[A-Za-z0-9-]+$/.test(label)) throw Error('Invalid release label');
    const data = source(input, id, hash);
    const target = join(lab, 'release-' + label);
    mkdirSync(target, 0o700); // exclusive, never reuse even a partial installation
    cpSync(input, target, { recursive: true, force: false, errorOnExist: true });
    source(target, id, hash);
    freeze(join(target, 'dist'));
    chmodSync(join(target, 'manifest.json'), 0o400);
    chmodSync(target, 0o511);
    const release = Object.freeze({ target, data, id, hash, label });
    releases.add(release);
    validate(release);
    return release;
  }
  function validate(release) {
    base();
    if (!releases.has(release)) throw Error('Unknown release');
    tree(release.target, true);
    return verify(release.target, release.id, release.hash);
  }
  function pointer(expected) {
    base();
    const stat = lstatSync(current, { throwIfNoEntry: false });
    if (!expected && !stat) return;
    if (!expected || !stat?.isSymbolicLink() || stat.uid !== process.getuid() ||
        stat.nlink !== 1 || readlinkSync(current) !== expected.target) throw Error('Unexpected current pointer');
  }
  function select(next, previous) {
    pointer(previous);
    if (!next) return unlinkSync(current);
    validate(next);
    const link = join(lab, 'next');
    symlinkSync(next.target, link);
    renameSync(link, current);
  }
  function begin(next, previous) {
    base();
    if (lstatSync(lock, { throwIfNoEntry: false })) throw Error('Busy or stale transaction. Stop for inspection.');
    pointer(previous);
    if (previous) validate(previous);
    validate(next);
    mkdirSync(lock, 0o700);
    const journal = join(lock, 'prior.json');
    const identity = release => release && { target: release.target, id: release.id, hash: release.hash };
    const saved = JSON.stringify({ previous: identity(previous), next: identity(next) });
    writeFileSync(journal, saved, { flag: 'wx', mode: 0o400 });
    const checkJournal = () => {
      base();
      trusted(lock);
      trusted(journal, true);
      if (readFileSync(journal, 'utf8') !== saved) throw Error('Transaction record changed');
    };
    const finish = () => {
      checkJournal();
      unlinkSync(journal);
      rmdirSync(lock);
    };
    let started = false;
    return async function activate(check, withdrawn) {
      if (started) throw Error('Spent transaction');
      started = true;
      checkJournal();
      if (previous) validate(previous);
      select(next, previous);
      try {
        pointer(next);
        await check(next, validate(next));
      } catch (cause) {
        try {
          checkJournal();
          select(previous, next);
          pointer(previous);
          if (previous) await check(previous, validate(previous));
          else await withdrawn();
        } catch (recovery) {
          throw new AggregateError([cause, recovery], 'Recovery failed. Stop, retain journal and inspect current.');
        }
        finish();
        const outcome = previous ? 'rollback verified' : 'withdrawal verified';
        throw Error('Activation failed, ' + outcome, { cause });
      }
      finish();
    };
  }
  function state() {
    try {
      base();
      if (!lstatSync(current, { throwIfNoEntry: false })) return 'withdrawn';
      const release = [...releases].find(item => item.target === readlinkSync(current));
      if (release) {
        pointer(release);
        return release.label;
      }
    } catch { /* An unreadable pointer must never be interpreted as withdrawal. */ }
    return 'unknown';
  }
  return { lab, current, install, begin, validate, state };
}
