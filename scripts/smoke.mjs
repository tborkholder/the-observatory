import assert from 'node:assert/strict';
import { get } from 'node:http';
import { security, types } from './http.mjs';

// Both previews and the isolated Caddy rehearsal exercise this same contract.
export async function smoke(origin, files, production = false) {
  assert.match(origin, /^http:\/\/127\.0\.0\.1:\d+$/);
  async function check(path, status, method = 'GET') {
    const response = await fetch(origin + path, { redirect: 'manual', method });
    assert.equal(response.status, status, method + ' ' + path);
    const get = key => response.headers.get(key);
    assert.equal(get('allow'), status === 405 ? 'GET, HEAD' : null, method + ' ' + path);
    for (const [key, value] of Object.entries(security)) assert.equal(get(key), value, path + ' ' + key);
    assert.equal(get('strict-transport-security'), null);
    assert.equal(get('access-control-allow-origin'), null);
    const eligible = production && status < 400 && !path.endsWith('.pdf');
    assert.equal(get('cache-control'), eligible ? 'no-cache' : 'no-store', path);
    assert.equal(get('x-robots-tag'), eligible ? null : 'noindex, nofollow', path);
    return response;
  }
  const wrongHost = await new Promise((resolve, reject) => {
    get(origin, { headers: { Host: 'other.invalid' } }, response => {
      response.resume();
      resolve(response.statusCode);
    }).on('error', reject);
  });
  assert.equal(wrongHost, 404);
  for (const [name, data] of files) {
    const path = '/' + name.replace(/index\.html$/, '');
    const mime = types[name.split('.').pop()];
    for (const method of ['GET', 'HEAD']) {
      const response = await check(path, name === '404.html' ? 404 : 200, method);
      const type = response.headers.get('content-type');
      assert.equal(type.split(';')[0], mime, path);
      if (mime === 'application/pdf') assert.equal(type, mime);
      const body = Buffer.from(await response.arrayBuffer());
      assert.ok(body.equals(method === 'HEAD' ? Buffer.alloc(0) : Buffer.from(data)), method + ' ' + path);
    }
    if (path.endsWith('/')) {
      const aliases = [path + 'index.html'];
      if (path !== '/') aliases.push(path.slice(0, -1));
      for (const alias of aliases) {
        const response = await check(alias + '?a=1', 308);
        assert.equal(new URL(response.headers.get('location'), origin + alias).href, origin + path + '?a=1');
      }
    }
  }
  for (const path of ['/unknown/', '/.git/config', '/manifest.json', '/scripts/build.mjs',
    '/public/observatory.png', '/other.png', '/other.pdf', '/observatory/', '/contracts/', '/projects//',
    '/%61bout/', '/resume/travis-borkholder-resume.pdf/', '/missing.mjs']) {
    const response = await check(path, 404);
    assert.match(response.headers.get('content-type'), /^text\/html/);
    assert.ok(Buffer.from(await response.arrayBuffer()).equals(Buffer.from(files.get('404.html'))), path);
  }
  for (const method of ['POST', 'PUT', 'DELETE']) await check('/about/', 405, method);
}
