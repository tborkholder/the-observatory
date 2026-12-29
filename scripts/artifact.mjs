import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { lstatSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { projectPath, validateRegistry } from '../src/contracts/validate-registry.mjs';
import registry from '../src/content/registry.json' with { type: 'json' };
import { resumeAsset } from '../src/content/resume.mjs';
import { checkShare } from './share.mjs';
import { checkResume } from './resume.mjs';
import { pages } from '../src/content/site.mjs';
import { modules, sceneFile } from './assets.mjs';

export const root = fileURLToPath(new URL('../', import.meta.url));
export const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();

export function revision() {
  if (git('status', '--porcelain', '--untracked-files=normal')) throw Error('Use a clean review checkout');
  return git('rev-parse', 'HEAD');
}

// Independent of both downloaded metadata and the contents of the output directory.
function expectedPaths() {
  const errors = validateRegistry(registry);
  if (errors.length) throw Error(errors.join('\n'));
  const routes = ['/', '/projects/', '/ai-engineering/', ...Object.keys(pages),
    ...registry.projects.map(project => projectPath(project.slug))];
  const names = [...routes.map(path => path.slice(1) + 'index.html'),
    '404.html', 'site.css', 'planet.svg', 'sitemap.xml', sceneFile, ...modules];
  for (const name of names) {
    if (!/^(?:[a-z0-9-]+\/)*[a-z0-9-]+\.(html|css|svg|xml|json|mjs)$/.test(name) ||
        name.split('/').some(part => /^(con|prn|aux|nul|com\d|lpt\d)$/.test(part))) {
      throw Error('Unsafe expected path');
    }
  }
  names.push('robots.txt', 'observatory.png');
  if (resumeAsset) names.push(resumeAsset.outputPath);
  if (new Set(names).size !== names.length) throw Error('Duplicate expected path');
  return names.sort();
}
export const paths = expectedPaths();

function directory(path) {
  // A trailing separator forces POSIX to follow a final directory symlink.
  path = resolve(path);
  const info = lstatSync(path);
  if (!info.isDirectory() || info.isSymbolicLink()) throw Error('Expected unlinked directory');
  return readdirSync(path);
}

function regular(path) {
  const info = lstatSync(path);
  if (!info.isFile() || info.nlink !== 1 || info.isSymbolicLink()) throw Error('Expected unlinked regular file');
  return readFileSync(path);
}

// Walk only known directories. Never use a manifest entry as a filesystem path.
export function snapshot(dist) {
  dist = resolve(dist);
  const files = new Map();
  function visit(prefix) {
    const names = directory(join(dist, prefix));
    for (const name of names) {
      const key = prefix + name;
      if (paths.includes(key)) files.set(key, regular(join(dist, key)));
      else if (paths.some(path => path.startsWith(key + '/'))) visit(key + '/');
      else throw Error('Unexpected dist entry: ' + key);
    }
  }
  visit('');
  for (const path of paths) if (!files.has(path)) throw Error('Missing dist file: ' + path);
  checkShare(files.get('observatory.png'));
  if (resumeAsset) checkResume(files.get(resumeAsset.outputPath));
  return files;
}

function manifest(files, { commit, run = null, pr = null }) {
  if (typeof commit !== 'string' || !/^[0-9a-f]{40}$/.test(commit)) throw Error('Invalid commit');
  for (const id of [run, pr]) {
    if (id !== null && (typeof id !== 'string' || !/^[1-9][0-9]{0,19}$/.test(id))) throw Error('Invalid reference');
  }
  const entries = paths.map(path => ({ path, sha256: sha256(files.get(path)) }));
  return Buffer.from(JSON.stringify({ version: 1, commit, run, pr, files: entries }, null, 2) + '\n');
}

export function verify(folder, commit, digest) {
  folder = resolve(folder);
  if (directory(folder).sort().join('/') !== 'dist/manifest.json') throw Error('Unexpected package contents');
  const bytes = regular(join(folder, 'manifest.json'));
  if (sha256(bytes) !== digest) throw Error('Manifest digest differs from reviewed digest');
  const info = JSON.parse(bytes);
  if (info.commit !== commit) throw Error('Wrong tested commit');
  const files = snapshot(join(folder, 'dist'));
  if (!manifest(files, info).equals(bytes)) throw Error('File hash or canonical manifest mismatch');
  return files;
}

export function pack(dist, folder, expected, info) {
  const files = snapshot(dist);
  if (expected.size !== paths.length) throw Error('Build and review allowlist differ');
  for (const path of paths) {
    if (!expected.has(path) || !files.get(path).equals(Buffer.from(expected.get(path)))) {
      throw Error('Output differs from validated build: ' + path);
    }
  }
  const bytes = manifest(files, info);
  mkdirSync(folder);
  for (const [path, data] of files) {
    const target = join(folder, 'dist', path);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, data, { flag: 'wx' });
  }
  writeFileSync(join(folder, 'manifest.json'), bytes, { flag: 'wx' });
  const digest = sha256(bytes);
  verify(folder, info.commit, digest);
  return digest;
}
