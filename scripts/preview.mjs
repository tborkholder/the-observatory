import { createServer } from 'node:http';
import { join } from 'node:path';
import { existsSync } from 'node:fs';
import { root, snapshot, verify, revision } from './artifact.mjs';
import { security, types } from './http.mjs';

const review = process.argv[2] === '--review';
const index = review ? 5 : 2;
const port = process.argv[index] ?? (review ? '4174' : '4173');
if (!/^\d+$/.test(port) || Number(port) > 65535 || process.argv.length > index + 1) {
  console.error('Choose one integer port from 0 to 65535. Use 0 for a free port.');
  process.exit(1);
}

const dist = join(root, 'dist');
if (!review && !existsSync(dist)) {
  console.error('Missing dist. Run npm run build first.');
  process.exit(1);
}
const files = review ? verify(process.argv[3], revision(), process.argv[4]) : snapshot(dist);
const routes = new Map([...files.keys()].map(name => ['/' + name.replace(/index\.html$/, ''), name]));

const server = createServer((req, res) => {
  const path = req.url.split('?')[0];
  const headers = { ...security, 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' };
  const local = /^(127\.0\.0\.1|localhost)(:\d+)?$/.test(req.headers.host);
  const allowed = req.method === 'GET' || req.method === 'HEAD';
  const canonical = path.endsWith('/index.html') ? path.slice(0, -'index.html'.length) : path + '/';
  if (local && allowed && routes.has(canonical)) {
    res.writeHead(308, { ...headers, Location: canonical + req.url.slice(path.length) }).end();
    return;
  }
  const name = (local && allowed && routes.get(path)) || '404.html';
  const body = files.get(name);
  const mime = types[name.split('.').pop()];
  const status = !allowed ? 405 : name === '404.html' ? 404 : 200;
  if (!allowed) headers.Allow = 'GET, HEAD';
  res.writeHead(status, {
    ...headers, 'Content-Length': body.length,
    'Content-Type': ['application/pdf', 'image/png'].includes(mime) ? mime : mime + '; charset=utf-8'
  });
  res.end(body);
});

server.on('error', error => {
  if (error.code !== 'EADDRINUSE') throw error;
  console.error(`Port ${port} is busy. Stop your own preview with Ctrl+C or choose a free port (0 for automatic).`);
  process.exitCode = 1;
});
server.listen(Number(port), '127.0.0.1', () => {
  console.log('Preview at http://127.0.0.1:' + server.address().port + '/');
});
