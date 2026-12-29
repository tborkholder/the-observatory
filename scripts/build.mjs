import { readFileSync, mkdirSync, writeFileSync, rmSync, lstatSync } from 'node:fs';
import { validateRegistry } from '../src/contracts/validate-registry.mjs';
import { origin, destinations } from '../src/content/site.mjs';
import { escape, render, sections } from '../src/pages/shell.mjs';
import { projectScene } from '../src/observatory/model.mjs';
import { modules, sceneFile } from './assets.mjs';

const read = path => readFileSync(new URL('../src/' + path, import.meta.url), 'utf8');
const registry = JSON.parse(read('content/registry.json'));
const studies = JSON.parse(read('content/studies.json'));
const errors = validateRegistry(registry);
if (errors.length) throw Error(errors.join('\n'));

const ids = new Set(registry.projects.map(p => p.id));
const reviewed = new Set(Object.values(destinations));
for (const href of reviewed) {
  const url = new URL(href);
  if (url.protocol !== 'https:' || url.username || url.password || url.href !== href) {
    throw Error('Expected a canonical HTTPS destination without credentials');
  }
}
if (!studies || typeof studies !== 'object' || Array.isArray(studies)) throw Error('Expected studies keyed by ID');
for (const id of Object.keys(studies)) {
  if (!ids.has(id)) throw Error('Unmatched study: ' + id);
}
for (const { id, links, evidence } of registry.projects) {
  const study = studies[id];
  if (!Object.hasOwn(studies, id) || !study || typeof study !== 'object' ||
      Object.keys(study).length !== Object.keys(sections).length) throw Error('Missing or invalid study: ' + id);
  for (const key of Object.keys(sections)) {
    if (typeof study[key] !== 'string' || !study[key].trim()) throw Error(`Invalid study ${id}.${key}`);
  }
  for (const href of [...links.map(l => l.href), ...evidence.map(e => e.source).filter(Boolean)]) {
    if (!reviewed.has(href) && !/^\/(?:[a-z0-9-]+\/)*$/.test(href)) {
      throw Error('Unreviewed destination for ' + id);
    }
  }
}

// Compare HTML attributes to the same serialization used by the renderer.
// The registry and HTTPS allowlist above must still match exactly as raw URLs.
const reviewedAttributes = new Set([...reviewed].map(escape));
const scene = projectScene(registry);
const documents = render(registry.projects, studies);
const routes = [...documents.keys()].filter(path => path !== '/404.html');
const files = new Map([
  ['site.css', read('styles/site.css').replaceAll('\r\n', '\n')],
  ['planet.svg', read('styles/planet.svg').replaceAll('\r\n', '\n')],
  ['sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${routes.map(path => `<url><loc>${origin}${path}</loc></url>`).join('\n')}
</urlset>`]
]);
for (const world of scene.worlds) {
  if (!documents.has(world.path)) throw Error('Missing scene route: ' + world.path);
}
files.set(sceneFile, JSON.stringify(scene));
for (const name of modules) {
  const code = read(name).replaceAll('\r\n', '\n');
  if (!code.trim()) throw Error('Empty module: ' + name);
  for (const [, specifier] of code.matchAll(/^import .*?from ['"]([^'"]+)['"]/gm)) {
    const url = new URL(specifier, 'https://local.invalid/' + name);
    if (!specifier.startsWith('.') || !modules.includes(url.pathname.slice(1))) {
      throw Error('Undeclared module: ' + specifier);
    }
  }
  files.set(name, code);
}
for (const [path, html] of documents) {
  const scripts = html.match(/<script\b[^>]*>[\s\S]*?<\/script>/gi) ?? [];
  const entry = '<script type="module" src="/observatory/entry.mjs"></script>';
  if (scripts.join('') !== (path === '/' ? entry : '') || !files.has('observatory/entry.mjs')) {
    throw Error('Unexpected script configuration on ' + path);
  }
  if (path !== '/404.html' && !/^\/(?:[a-z0-9-]+\/)*$/.test(path)) throw Error('Unsafe route: ' + path);
  for (const [, href] of html.matchAll(/(?:href|src)="([^"]*)"/g)) {
    if ((path === '/' && href === '/observatory/entry.mjs') ||
        href === '#main' || href === origin + path || routes.includes(href) ||
        href === '/site.css' || href === '/planet.svg' || reviewedAttributes.has(href)) continue;
    throw Error(`Broken link on ${path}: ${href}`);
  }
  files.set(path === '/404.html' ? '404.html' : path.slice(1) + 'index.html', html);
}

// All records and rendered links checked before touching the disposable tree.
// Write the entry point last so an interrupted write cannot look complete.
const out = new URL('../dist', import.meta.url);
if (lstatSync(out, { throwIfNoEntry: false })?.isSymbolicLink()) throw Error('Refusing linked dist');
rmSync(out, { recursive: true, force: true });
try {
  for (const [name, body] of files) {
    if (name === 'index.html') continue;
    const file = new URL('../dist/' + name, import.meta.url);
    mkdirSync(new URL('.', file), { recursive: true });
    writeFileSync(file, body);
  }
  writeFileSync(new URL('../dist/index.html', import.meta.url), files.get('index.html'));
} catch (error) {
  rmSync(out, { recursive: true, force: true });
  throw error;
}
console.log(`Built ${routes.length} routes plus 404 in dist/`);
