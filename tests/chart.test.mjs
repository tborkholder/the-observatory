import { eraFrom, command } from '../src/observatory/time.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { projectScene, present, validateScene, initial, restore, transition } from '../src/observatory/model.mjs';
import { layout, backing, artwork } from '../src/observatory/layout.mjs';
import { pulse, glint, orbits } from '../src/observatory/render.mjs';
import { eligible, scheduler } from '../src/observatory/motion.mjs';
import { synthetic } from './worlds.mjs';

const scene = count => projectScene(synthetic(count).registry);

test('projection is exact, safe and deterministic across registry order', () => {
  const { registry } = synthetic(12);
  const output = projectScene(registry);
  registry.projects.reverse();
  assert.equal(JSON.stringify(projectScene(registry)), JSON.stringify(output));
  assert.deepEqual(Object.keys(output.worlds[0]).sort(),
    'category featured id path role slug status summary title visual'.split(' '));
  for (const w of output.worlds) assert.equal(w.path, '/projects/' + w.slug + '/');
  assert.deepEqual(output.worlds.slice(0, 4).map(w => w.id), ['fixture-00','fixture-05','fixture-10','fixture-01']);
  assert.equal(initial(output.worlds), 'fixture-01');
  assert.equal(initial(scene(1).worlds), 'fixture-00');
  assert.equal(initial(scene(0).worlds), undefined);
});

test('reject the entire scene on any malformed record or projection', () => {
  const data = scene(6);
  for (const value of [null, [], { ...data, schemaVersion: 2 }, { ...data, extra: 1 }, { ...data, worlds: {} }]) {
    assert.throws(() => validateScene(value));
  }
  const [a, b] = data.worlds;
  for (const patch of [{ id: b.id }, { slug: b.slug, path: b.path }, { path: '//example.org' },
    { path: '/projects/other/' }, { slug: '../x' }, { slug: 'con', path: '/projects/con/' },
    { title: ' ' }, { summary: [] }, { role: false },
    { category: 'other' }, { status: 'live' }, { id: 'UPPER' }, { featured: 1 }, { links: [] },
    ...[{ seed: -1 }, { palette: ['red'] }, { scale: 3 }, { orbitGroup: 6 }, { extra: 1 }]
      .map(change => ({ visual: { ...a.visual, ...change } }))]) {
    assert.throws(() => validateScene({ ...data, worlds: [{ ...a, ...patch }, b] }));
  }
});

test('URL restoration and intentional transitions preserve unrelated state', () => {
  const { worlds } = scene(6);
  const first = initial(worlds);
  for (const search of ['', '?world', '?world=%zz', '?world=unknown', '?world=synthetic-0&world=synthetic-1']) {
    assert.equal(restore(worlds, new URL('https://example.org/' + search)), first);
  }
  const url = new URL('https://example.org/?tag=one&world=synthetic-0&tag=two#main');
  assert.equal(restore(worlds, url), worlds[0].id);
  assert.equal(transition(worlds, worlds[0].id, url, { id: worlds[0].id }), null);
  const last = transition(worlds, worlds[0].id, url, { step: -1 });
  assert.equal(last.id, worlds.at(-1).id);
  assert.equal(transition(worlds, last.id, last.url, { step: 1 }).id, worlds[0].id);
  const reset = transition(worlds, last.id, last.url, { reset: true });
  assert.equal(reset.id, first);
  assert.equal(reset.url.search + reset.url.hash, '?tag=one&tag=two#main');
  assert.equal(transition(worlds, first, reset.url, { reset: true }), null);
  assert.ok(transition(worlds, first, new URL('https://example.org/?world=bogus'), { reset: true }));
});

test('bounded deterministic paging across widths, measured labels, scales and groups', () => {
  assert.equal(layout([], new Map(), 300, 390), null);
  for (const count of [1, 6, 12]) {
    const { worlds } = scene(count);
    const sizes = new Map(worlds.map(w => [w.id, w.title.length > 20 ?
      { width: 168, height: 172 } : { width: 103, height: 110 }]));
    assert.equal(layout(worlds, sizes, 70, 90), null);
    for (const width of [288, 351, 439, 440, 639, 640, 690, 1024]) {
      const result = layout(worlds, sizes, width, 390);
      assert.ok(result, 'width ' + width);
      assert.deepEqual(layout(worlds, sizes, width, 390), result);
      assert.ok(result.capacity <= (width < 440 ? 2 : width < 640 ? 4 : 6));
      assert.deepEqual(result.pages.flat().map(p => p.world), worlds);
      for (const page of result.pages) {
        const others = [result.star];
        for (const item of page) {
          assert.ok(item.left >= 8 && item.top >= 8 && item.left + item.width <= width - 8 &&
            item.top + item.height <= result.height - 8 && item.width >= 44 && item.height >= 44);
          for (const other of others) assert.ok(item.left + item.width + 8 <= other.left ||
            other.left + other.width + 8 <= item.left || item.top + item.height + 8 <= other.top ||
            other.top + other.height + 8 <= item.top);
          others.push(item);
        }
      }
    }
  }
  assert.deepEqual(backing(300, 400, 4), [600, 800]);
  const [w, h] = backing(2000, 1900, 3);
  assert.ok(w * h <= 2_000_000);
});

test('one bounded loop cancels on every inactive state and respects persistent pause', () => {
  const pending = new Map(), draws = [];
  let id = 0;
  const sync = scheduler(t => draws.push(t), fn => { pending.set(++id, fn); return id; }, key => pending.delete(key));
  const active = { ready: true, visible: true, active: true, onscreen: true, paused: false, reduced: false };
  sync({ ...active, reduced: true });
  assert.equal(pending.size, 0);
  for (const key of Object.keys(active)) {
    sync(active);
    sync(active);
    assert.equal(pending.size, 1);
    const change = { [key]: !active[key] };
    assert.equal(eligible({ ...active, ...change }), false);
    sync(change);
    assert.equal(pending.size, 0);
  }
  sync(active);
  for (const t of [0, 15, 32, 34, 50, 68]) {
    const callback = pending.get(id);
    pending.delete(id);
    callback(t);
  }
  assert.deepEqual(draws, [0, 34, 68]);
  sync({ paused: true });
  sync({ visible: false, active: false });
  sync({ visible: true, active: true });
  assert.equal(pending.size, 0);
});

test('ambient waves are bounded, smooth, seeded and periodic across clock wrap', () => {
  for (const period of [4000, 5000, 6000, 8000, 20000]) {
    for (const phase of [0, .17, .41, .73]) {
      for (let time = 0; time < period; time += 37) {
        const value = pulse(time, period, phase);
        assert.ok(value >= 0 && value <= 1);
        assert.ok(Math.abs(value - pulse(time + 34, period, phase)) < .03);
        assert.ok(Math.abs(value - pulse(time + 120000, period, phase)) < 1e-12);
      }
    }
    assert.equal(pulse(period / 4, period), 1);
    assert.equal(pulse(0, period, .75), 0);
  }
});

test('clock advances only during eligible frames and resumes at the frozen phase', () => {
  let tick;
  const samples = [];
  const sync = scheduler(t => samples.push(t), fn => { tick = fn; return 1; }, () => { tick = null; });
  sync({ ready: true, visible: true, active: true, onscreen: true });
  tick(1234);
  tick(1284);
  sync({ visible: false });
  assert.equal(tick, null);
  sync({ visible: true });
  tick(50000);
  tick(50020);
  tick(50040);
  tick(170010);
  assert.deepEqual(samples, [0, 50, 50, 90, 60]);
});

test('four orbit lights stay on their tracks and repeat without a seam', () => {
  const tracks = orbits(600, 400);
  assert.equal(tracks.length, 4);
  for (const t of tracks) {
    const [x, y] = glint(t, 0);
    const [u, v] = glint(t, 1500);
    const [a, b] = glint(t, 120000);
    assert.ok(Math.hypot(x - a, y - b) < 1e-8);
    assert.ok(Math.hypot(x - u, y - v) > 25);
    assert.ok(Math.abs(((u*t.cos + v*t.sin)/t.rx)**2 + ((v*t.cos - u*t.sin)/t.ry)**2 - 1) < 1e-8);
  }
});

test('only a single exact supported era activates the timeline', () => {
  const parse = query => eraFrom(new URL('https://example.org/?' + query));
  for (const key of ['1990s','2000s','2010s','2020s','Today']) assert.equal(parse('era=' + key), key);
  for (const value of ['','era=today','era=Today&era=Today','era=constructor','era=%zz','era=1990s%00']) {
    assert.equal(parse(value), null);
  }
});

test('prompt can only dispatch reviewed words', () => {
  for (const word of ['resume','résumé','about','contact','projects']) {
    assert.equal(command(' ' + word.toUpperCase() + ' '), '/' + (word === 'résumé' ? 'resume' : word) + '/');
  }
  for (const action of ['help','exit','dev']) assert.equal(command(action), action);
  for (const text of ['constructor','__proto__','/contact/','//invalid','dev;exit','<img>','javascript:1']) {
    assert.equal(command(text), null);
  }
});

test('spacious artwork grows within measured targets and scales down on phones', () => {
  const world = { id: 'customer-dashboard', visual: { scale: 1.08 } };
  const [styled] = present([world]);
  const desktop = artwork(styled, 648);
  const phone = artwork(styled, 350);
  assert.ok(desktop.radius >= 32 * 1.35 && desktop.radius <= 32 * 1.5);
  assert.ok(phone.radius < desktop.radius && phone.radius >= 32);
  for (const art of [desktop, phone]) {
    assert.ok(art.minWidth >= art.radius * 3.12);
    assert.ok(art.marker >= art.radius + 9);
  }
});
