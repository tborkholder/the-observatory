import assert from 'node:assert/strict';
import { get } from 'node:http';
import { security, types } from './http.mjs';

// Both previews and the isolated Caddy rehearsal exercise this same contract.
export async function smoke(origin, files, production = false) {
  assert.match(origin, /^http:\/\/127\.0\.0\.1:[1-9]\d{0,4}$/);
  assert.ok(Number(origin.split(':').at(-1)) <= 65535);
  async function check(path, status, method = 'GET') {
    const label = method + ' ' + path + ' ';
    const response = await fetch(origin + path, { redirect: 'manual', method, signal: AbortSignal.timeout(10000) })
      .catch(() => { throw Error(label + 'request failed'); });
    assert.equal(response.status, status, label + 'status');
    const get = key => response.headers.get(key);
    assert.equal(get('allow'), status === 405 ? 'GET, HEAD' : null, label + 'Allow');
    for (const [key, value] of Object.entries(security)) assert.equal(get(key), value, label + key);
    assert.equal(get('strict-transport-security'), null, label + 'HSTS');
    assert.equal(get('access-control-allow-origin'), null, label + 'CORS');
    const eligible = production && status < 400 && !path.endsWith('.pdf');
    assert.equal(get('cache-control'), eligible ? 'no-cache' : 'no-store', label + 'cache-control');
    assert.equal(get('x-robots-tag'), eligible ? null : 'noindex, nofollow', label + 'x-robots-tag');
    return response;
  }
  const wrongHost = await new Promise((resolve, reject) => {
    get(origin, { timeout: 10000, headers: { Host: 'other.invalid' } }, response => {
      response.resume();
      resolve(response.statusCode);
    }).on('timeout', function () { this.destroy(Error('Wrong-host check timed out')); }).on('error', reject);
  });
  assert.equal(wrongHost, 404, 'GET / wrong Host');
  for (const [name, data] of files) {
    const path = '/' + name.replace(/index\.html$/, '');
    const mime = types[name.split('.').pop()];
    for (const method of ['GET', 'HEAD']) {
      const response = await check(path, name === '404.html' ? 404 : 200, method);
      const type = response.headers.get('content-type');
      assert.equal(type?.split(';')[0], mime, method + ' ' + path + ' MIME');
      if (mime === 'application/pdf') assert.equal(type, mime, path + ' PDF MIME');
      const body = Buffer.from(await response.arrayBuffer());
      assert.ok(body.equals(method === 'HEAD' ? Buffer.alloc(0) : Buffer.from(data)), method + ' ' + path + ' body');
    }
    if (path.endsWith('/')) {
      const aliases = [path + 'index.html'];
      if (path !== '/') aliases.push(path.slice(0, -1));
      for (const alias of aliases) {
        const response = await check(alias + '?a=1', 308);
        assert.equal(new URL(response.headers.get('location'), origin + alias).href, origin + path + '?a=1', alias + ' Location');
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
