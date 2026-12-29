import { createServer } from 'node:http';
import { readFileSync, readdirSync } from 'node:fs';

const root = new URL('../dist/', import.meta.url);
const types = { html: 'text/html', css: 'text/css', svg: 'image/svg+xml', xml: 'application/xml' };
const files = new Map();
function collect(dir, prefix) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = prefix + entry.name;
    if (entry.isDirectory() && /^[a-z0-9-]+$/.test(entry.name)) {
      collect(new URL(entry.name + '/', dir), path + '/');
    } else if (entry.isFile() && /^(index\.html|404\.html|planet\.svg|site\.css|sitemap\.xml)$/.test(entry.name)) {
      files.set(path.replace(/index\.html$/, ''), [new URL(entry.name, dir), types[entry.name.split('.').pop()]]);
    }
  }
}
collect(root, '/');
if (!files.has('/') || !files.has('/404.html')) throw Error('Run npm run build first');

createServer((req, res) => {
  const path = req.url.split('?')[0];
  const [file, type] = files.get(path) ?? files.get('/404.html');
  try {
    const body = readFileSync(file);
    res.writeHead(files.has(path) && path !== '/404.html' ? 200 : 404, {
      'Content-Type': type + '; charset=utf-8', 'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff', 'X-Robots-Tag': 'noindex'
    });
    res.end(body);
  } catch {
    res.writeHead(503).end('Rebuild and restart preview.');
  }
}).listen(4173, '127.0.0.1', () => console.log('Preview at http://127.0.0.1:4173/'));
