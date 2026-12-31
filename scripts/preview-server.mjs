import { createServer } from 'node:http';
import { security, types } from './http.mjs';

export function preview(files) {
  const routes = new Map([...files.keys()].map(name => ['/' + name.replace(/index\.html$/, ''), name]));

  return createServer((req, res) => {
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
}
