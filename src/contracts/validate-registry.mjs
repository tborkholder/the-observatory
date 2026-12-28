// Public registry contract v1. Does not validate truth, rights or external availability.
const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const categorySet = new Set(['engineering', 'ai-engineering', 'games', 'creative', 'experiments']);
const statusSet = new Set(['concept', 'prototype', 'in-development', 'released', 'archived']);
const basisSet = new Set(['public-source', 'firsthand', 'measurement', 'illustrative']);
const linkSet = new Set(['source', 'demo', 'article']);
const isObject = x => x !== null && typeof x === 'object' && !Array.isArray(x);
const nonempty = x => typeof x === 'string' && x.trim().length > 0;
const has = (obj, key) => Object.hasOwn(obj, key);

function safeUrl(value, allowRelative = true) {
  // Do not allow control characters, credentials, backslashes, protocol-relative URLs,
  // URL path normalization tricks, or encoded slashes/backslashes/control characters.
  if (typeof value !== 'string' || /[\s\\\u0000-\u001f\u007f]|%(?:2f|5c|0[0-9a-f]|1[0-9a-f]|7f)/i.test(value)) return false;
  if (allowRelative && value.startsWith('/') && !value.startsWith('//')) {
    try {
      const base = 'https://observatory.invalid';
      return new URL(value, base).origin === base;
    } catch { return false; }
  }
  if (!value.startsWith('https://')) return false;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' && Boolean(parsed.hostname) && !parsed.username && !parsed.password;
  } catch { return false; }
}

export function validateRegistry(registry) {
  const errors = [];
  function check(condition, message) { if (!condition) errors.push(message); }
  function record(value, required, optional, path) {
    if (!isObject(value)) { errors.push(path + ' must be an object'); return false; }
    for (const key of required) check(has(value, key), path + '.' + key + ' is required');
    for (const key of Object.keys(value)) check(required.includes(key) || optional.includes(key), path + '.' + key + ' is unknown');
    return true;
  }
  function array(value, path, visitor) {
    if (!Array.isArray(value)) { errors.push(path + ' must be an array'); return; }
    value.forEach((item, index) => visitor(item, path + '[' + index + ']'));
  }
  const ids = new Set(), slugs = new Set();
  if (!record(registry, ['schemaVersion', 'projects'], [], 'registry')) return errors;
  check(registry.schemaVersion === 1, 'registry.schemaVersion must be 1');
  array(registry.projects, 'registry.projects', (p, path) => {
    if (!record(p, ['id','slug','title','summary','role','category','status','featured','tags','visual','evidence','links'], [], path)) return;
    for (const [key, seen] of [['id', ids], ['slug', slugs]]) {
      check(typeof p[key] === 'string' && slugPattern.test(p[key]), path + '.' + key + ' must be kebab-case');
      check(!seen.has(p[key]), path + '.' + key + ' must be unique');
      seen.add(p[key]);
    }
    for (const key of ['title','summary','role']) check(nonempty(p[key]), path + '.' + key + ' must be nonempty text');
    check(categorySet.has(p.category), path + '.category is invalid');
    check(statusSet.has(p.status), path + '.status is invalid');
    check(typeof p.featured === 'boolean', path + '.featured must be boolean');
    if (Array.isArray(p.tags)) {
      check(p.tags.length > 0, path + '.tags cannot be empty');
      check(new Set(p.tags).size === p.tags.length, path + '.tags must be unique');
    }
    array(p.tags, path + '.tags', (t, at) => check(nonempty(t), at + ' must be nonempty text'));
    if (record(p.visual, ['seed','palette','scale','orbitGroup'], [], path + '.visual')) {
      const v = p.visual;
      check(Number.isInteger(v.seed) && v.seed >= 0 && v.seed <= 4294967295, path + '.visual.seed out of range');
      check(Number.isFinite(v.scale) && v.scale >= .5 && v.scale <= 2, path + '.visual.scale out of range');
      check(Number.isInteger(v.orbitGroup) && v.orbitGroup >= 1 && v.orbitGroup <= 5, path + '.visual.orbitGroup out of range');
      if (Array.isArray(v.palette)) check(v.palette.length >= 2 && v.palette.length <= 4, path + '.visual.palette requires 2–4 colors');
      array(v.palette, path + '.visual.palette', (c, at) => check(typeof c === 'string' && /^#[0-9a-fA-F]{6}$/.test(c), at + ' must be a hex color'));
    }
    array(p.evidence, path + '.evidence', (e, at) => {
      if (!record(e, ['claim','basis','versionOrDate'], ['source'], at)) return;
      for (const key of ['claim','versionOrDate']) check(nonempty(e[key]), at + '.' + key + ' must be nonempty text');
      check(basisSet.has(e.basis), at + '.basis is invalid');
      if (has(e,'source')) check(safeUrl(e.source, false), at + '.source must be a safe HTTPS URL');
    });
    array(p.links, path + '.links', (l, at) => {
      if (!record(l, ['label','kind','href'], [], at)) return;
      check(nonempty(l.label), at + '.label must be nonempty text');
      check(linkSet.has(l.kind), at + '.kind is invalid');
      check(safeUrl(l.href), at + '.href must be a safe relative or HTTPS URL');
    });
  });
  return errors;
}

export function projectPath(slug) {
  if (typeof slug !== 'string' || !slugPattern.test(slug)) throw new TypeError('Invalid project slug');
  return '/projects/' + slug + '/';
}
