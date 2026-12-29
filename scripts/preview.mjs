import { createServer } from 'node:http';
import { readFileSync, readdirSync } from 'node:fs';
import { readResume } from './resume.mjs';
import { resumeAsset } from '../src/content/resume.mjs';
import { modules, sceneFile } from './assets.mjs';

const root = new URL('../dist/', import.meta.url);
const types = { html: 'text/html', css: 'text/css', svg: 'image/svg+xml', xml: 'application/xml',
  mjs: 'text/javascript', json: 'application/json' };
const files = new Map();
function collect(dir, prefix) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = prefix + entry.name;
    if (entry.isDirectory() && /^[a-z0-9-]+$/.test(entry.name)) {
      collect(new URL(entry.name + '/', dir), path + '/');
    } else if (entry.isFile() && (modules.includes(path.slice(1)) || path === '/' + sceneFile)) {
      files.set(path, [new URL(entry.name, dir), path.endsWith('.json') ? 'application/json' : 'text/javascript']);
    } else if (entry.isFile() && (entry.name === 'index.html' ||
        ['404.html', 'planet.svg', 'site.css', 'sitemap.xml'].includes(path.slice(1)))) {
      files.set(path.replace(/index\.html$/, ''), [new URL(entry.name, dir), types[entry.name.split('.').pop()]]);
    }
  }
}
const review = process.argv[2] === '--review';
if (review) {
  const { verify, revision } = await import('./artifact.mjs');
  const commit = revision();
  const snapshot = verify(process.argv[3], commit, process.argv[4]);
  for (const [name, data] of snapshot) {
    files.set('/' + name.replace(/index\.html$/, ''), [data,
      name === resumeAsset?.outputPath ? resumeAsset.mediaType : types[name.split('.').pop()]]);
  }
  console.log('Verified checkout:', commit);
} else {
  collect(root, '/');
  const pdf = readResume(root, false);
  if (pdf) files.set(resumeAsset.href, [pdf, resumeAsset.mediaType]);
}
if (!files.has('/') || !files.has('/404.html')) throw Error('Run npm run build first');

createServer((req, res) => {
  const path = req.url.split('?')[0];
  const [file, type] = files.get(path) ?? files.get('/404.html');
  try {
    const body = Buffer.isBuffer(file) ? file : readFileSync(file);
    res.writeHead(files.has(path) && path !== '/404.html' ? 200 : 404, {
      'Content-Type': type === 'application/pdf' ? type : type + '; charset=utf-8',
      'Content-Length': body.length, 'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff', 'X-Robots-Tag': 'noindex'
    });
    res.end(body);
  } catch {
    res.writeHead(503).end('Rebuild and restart preview.');
  }
}).listen(Number(review ? process.argv[5] ?? 4174 : process.argv[2] ?? 4173), '127.0.0.1', function () {
  console.log('Preview at http://127.0.0.1:' + this.address().port + '/');
});
