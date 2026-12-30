import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { withCatalog } from './catalog.mjs';
import { modules, sceneFile } from '../../scripts/assets.mjs';
import registry from '../../src/content/registry.json' with { type: 'json' };
import { projectScene, initial } from '../../src/observatory/model.mjs';

test.use({ javaScriptEnabled: true, hasTouch: true });
const real = projectScene(registry).worlds;
const home = real.find(w => w.id === initial(real));
const selected = '.world[aria-pressed="true"]';

async function scan(page) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']).analyze();
  expect(violations.map(v => [v.id, v.nodes.map(n => n.target)])).toEqual([]);
}

test('exact asset manifest, MIME types and 404s', async ({ request }) => {
  for (const path of [...modules, sceneFile]) {
    const response = await request.get('/' + path);
    expect(response.status()).toBe(200);
    expect(response.headers()['content-type']).toContain(path === sceneFile ? 'application/json' : 'text/javascript');
    expect(response.headers()['x-content-type-options']).toBe('nosniff');
  }
  for (const path of ['/scripts/build.mjs', '/observatory/Entry.mjs', '/observatory/unknown.mjs',
    '/src/content/registry.json', '/observatory/scene.json/']) expect((await request.get(path)).status()).toBe(404);
});

// Capture actual planet image centers independently of DOM label geometry.
async function instrument(page) {
  await page.addInitScript(() => {
    const proto = CanvasRenderingContext2D.prototype;
    const draw = proto.drawImage;
    window.framesDrawn = 0;
    proto.drawImage = function (image, x, y, w, h) {
      if (this.canvas.isConnected) {
        if (image.width === 160 && image.height === 160) window.centers.push([x + w / 2, y + h / 2]);
        else if (image.width === this.canvas.width && image.height === this.canvas.height) {
          window.centers = [];
          window.framesDrawn++;
        }
      }
      return draw.apply(this, arguments);
    };
  });
}

async function geometry(page) {
  await expect.poll(() => page.evaluate(() => {
    const stage = document.querySelector('.stage')?.getBoundingClientRect();
    if (!stage || !window.centers || document.documentElement.scrollWidth > innerWidth) return 'missing or overflow';
    const buttons = [...document.querySelectorAll('.world')].filter(b => getComputedStyle(b).visibility === 'visible');
    if (!buttons.length || buttons.length !== window.centers.length) return 'count';
    const boxes = [document.querySelector('.creator').getBoundingClientRect(),
      document.querySelector('.chart-tools').getBoundingClientRect()];
    for (const [i, button] of buttons.entries()) {
      const r = button.getBoundingClientRect();
      const [x, y] = window.centers[i];
      if (r.width < 44 || r.height < 44 || button.scrollWidth > button.clientWidth + 1 ||
          r.left < stage.left + 7 || r.right > stage.right - 7 || r.top < stage.top + 7 ||
          r.bottom > stage.bottom - 7) return 'bounds ' + button.textContent;
      if (Math.abs(r.left + r.width / 2 - stage.left - x) > 1 ||
          Math.abs(r.top + parseFloat(getComputedStyle(button).paddingTop) / 2 - stage.top - y) > 1) return 'alignment';
      if (boxes.some(b => r.left < b.right + 7 && r.right > b.left - 7 &&
          r.top < b.bottom + 7 && r.bottom > b.top - 7)) return 'overlap';
      boxes.push(r);
    }
    return 'ok';
  })).toBe('ok');
}

async function checkSelection(page, world) {
  await expect(page.locator(selected)).toBeVisible();
  await expect(page.locator(selected)).toHaveAccessibleName(world.title);
  await expect(page.locator('.selection h2')).toHaveText(world.title);
  await expect(page.locator('.selection a')).toHaveAttribute('href', world.path);
}

test('real home, focus, touch, reduced motion, canonical return and axe', async ({ page }) => {
  await instrument(page);
  await page.goto('/');
  await checkSelection(page, home);
  await expect(page.locator('.summary')).toHaveText(await page.locator('[data-world="observatory"] .outcome').textContent());
  await expect(page.locator('.selection .role')).toContainText(home.role);
  await expect(page.locator('.stationary')).toBeVisible();
  await expect(page.locator('.motion')).toBeHidden();
  if (real.length === 1) {
    await expect(page.locator('.reset')).toBeHidden();
    await expect(page.locator('.paging')).toBeHidden();
  }
  await page.locator('.hero a').last().focus();
  await page.keyboard.press('Tab');
  await expect(page.locator(selected)).toBeFocused();
  await expect(page.locator(selected)).toHaveCSS('outline-width', '3px');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL('/');
  await expect(page.locator('.selection')).toBeVisible();
  await scan(page);
  await page.keyboard.press('Escape');
  await expect(page.locator(selected)).toBeFocused();
  for (const width of [1440,1024,768,390,320]) {
    await page.setViewportSize({ width, height: 800 });
    await geometry(page);
  }
  await page.locator(selected).tap();
  await page.locator('.selection a').tap();
  await expect(page).toHaveURL(home.path);
  await page.goBack();
  await checkSelection(page, home);
});

test('empty isolated catalog keeps the static homepage and usable project index', async ({ page }) => {
  await withCatalog(0, async url => {
    await page.goto(url, { waitUntil: 'networkidle' });
    await expect(page.locator('.sky img')).toBeVisible();
    await expect(page.locator('.chart')).toHaveCount(0);
    await page.locator('.hero .primary').tap();
    await expect(page.locator('#work')).toContainText('No featured worlds');
    await page.locator('.work-head a').tap();
    await expect(page.locator('main')).toContainText('No project case studies');
  });
});

test('all published worlds retain selection, fit and open their canonical stories', async ({ page }) => {
  test.setTimeout(90000);
  await instrument(page);
  await page.goto('/');
  await checkSelection(page, home);
  await expect(page.locator('.reset')).toBeHidden();
  for (const width of [320,390,768,1024,1440]) {
    await page.setViewportSize({ width, height: 800 });
    await geometry(page);
    for (const world of [...real.slice(1), home]) {
      const target = page.getByRole('button', { name: world.title, exact: true });
      if (await page.locator('.paging').isVisible()) {
        await page.locator('.next').press('Enter');
      } else {
        await target.press('Enter');
        await page.keyboard.press('Escape');
        await expect(target).toBeFocused();
      }
      await checkSelection(page, world);
      await geometry(page);
      expect(new URL(page.url()).searchParams.get('world')).toBe(world.slug);
    }
  }
  await expect(page.locator('.world:visible')).toHaveCount(real.length);
  await expect(page.locator('.paging')).toBeHidden();
  await expect(page.locator('.reset')).toBeVisible();
  await page.locator('.reset').press('Enter');
  await expect(page.locator('.reset')).toBeHidden();
  await expect(page.locator(selected)).toBeFocused();
  for (const world of real) {
    await page.getByRole('button', { name: world.title, exact: true }).tap();
    await checkSelection(page, world);
    await page.locator('.selection a').tap();
    await expect(page).toHaveURL(world.path);
    await page.goBack();
    await checkSelection(page, world);
  }
});

test('single-world reset follows the query through Back and Forward', async ({ page }) => {
  await withCatalog(1, async (url, [only]) => {
    const reset = page.locator('.reset');
    const paging = page.locator('.paging');
    await page.goto(url);
    await checkSelection(page, only);
    await expect(reset).toBeHidden();
    await expect(paging).toBeHidden();

    for (const query of [only.slug, 'unknown', only.slug + '&world=unknown']) {
      const original = url + '?world=' + query + '&tag=one#main';
      await page.goto(original);
      await checkSelection(page, only);
      await expect(page).toHaveURL(original);
      await expect(paging).toBeHidden();
      await expect(reset).toBeVisible();
      await expect(reset).toBeEnabled();
      await reset.focus();
      await page.keyboard.press('Enter');
      await expect(page).toHaveURL(url + '?tag=one#main');
      await expect(reset).toBeHidden();
      await expect(page.locator(selected)).toBeFocused();
      await page.goBack();
      await expect(page).toHaveURL(original);
      await expect(reset).toBeVisible();
      await expect(reset).toBeEnabled();
      await page.goForward();
      await expect(page).toHaveURL(url + '?tag=one#main');
      await expect(reset).toBeHidden();
      await expect(paging).toBeHidden();
      await checkSelection(page, only);
    }
  });
});

for (const count of [6, 12]) test(count + ' synthetic worlds at all widths, wrapping and focus', async ({ page }) => {
  test.setTimeout(120000);
  await instrument(page);
  await withCatalog(count, async (url, worlds) => {
    await page.goto(url + '?world=' + worlds.at(-1).slug);
    await checkSelection(page, worlds.at(-1));
    await scan(page);
    for (const width of [1440,1024,768,390,320]) {
      await page.setViewportSize({ width, height: 800 });
      await geometry(page);
      const paged = await page.locator('.paging').isVisible();
      expect(paged).toBe(await page.locator('.world:visible').count() < count);
      if (paged) await page.locator('.next').focus();
      for (const world of worlds) {
        const target = paged ? page.locator('.next') : page.getByRole('button', { name: world.title, exact: true });
        if (!paged) await target.focus();
        await page.keyboard.press('Enter');
        if (!paged) await page.keyboard.press('Escape');
        await checkSelection(page, world);
        await expect(target).toBeFocused();
        await geometry(page);
      }
    }
    await page.locator('.next').tap();
    await checkSelection(page, worlds[0]);
    await page.locator('.previous').tap();
    await checkSelection(page, worlds.at(-1));
    await page.locator('.reset').tap();
    await checkSelection(page, worlds.find(w => w.featured));
    await expect(page).toHaveURL(url);
    await expect(page.locator('.reset')).toBeHidden();
    await scan(page);
  });
});

test('intentional selection, history, refresh and detail return', async ({ page }) => {
  test.setTimeout(60000);
  await withCatalog(6, async (url, worlds) => {
    const start = worlds.find(w => w.featured);
    const other = worlds[0];
    for (const query of ['', '?world=%zz', '?world=missing', '?world=synthetic-0&world=synthetic-1']) {
      await page.goto(url + query);
      await checkSelection(page, start);
      await expect(page).toHaveURL(url + query);
    }
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(url + '?tag=one#main');
    const first = page.getByRole('button', { name: other.title, exact: true });
    // The focused world leaves the visible page when the width drops to two slots.
    await first.focus();
    await page.setViewportSize({ width: 320, height: 700 });
    await expect(page.locator(selected)).toBeFocused();
    await page.setViewportSize({ width: 1440, height: 900 });
    await first.hover();
    await first.focus();
    await checkSelection(page, start);
    const length = () => page.evaluate(() => history.length);
    const before = await length();
    await page.keyboard.press('Space');
    await checkSelection(page, other);
    await expect(page.locator('.selection')).toBeVisible();
    await page.keyboard.press('Escape');
    await first.click();
    await page.locator('.selection .dismiss').click();
    await expect(page).toHaveURL(url + '?tag=one&world=' + other.slug + '#main');
    expect(await length()).toBe(before + 1);
    await page.locator(selected).focus();
    await page.setViewportSize({ width: 320, height: 700 });
    await expect(page.locator(selected)).toBeFocused();
    expect(await length()).toBe(before + 1);
    await page.reload();
    await checkSelection(page, other);
    await expect(page.locator('.selection')).toBeHidden();
    await page.locator(selected).click();
    await page.locator('.selection a').click();
    await expect(page).toHaveURL(url.slice(0, -1) + other.path);
    await page.goBack();
    await checkSelection(page, other);
    await page.locator('.reset').click();
    await expect(page).toHaveURL(url + '?tag=one#main');
    await page.goBack();
    await checkSelection(page, other);
    await page.goForward();
    await checkSelection(page, start);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.locator('.world:visible[aria-pressed="false"]').first().tap();
    await expect(page.locator('.selection h2')).not.toHaveText(start.title);
  });
});

test('motion stops offscreen, on pagehide, preference change and persistent pause', async ({ page }) => {
  await instrument(page);
  await page.setViewportSize({ width: 1024, height: 380 });
  await page.goto('/');
  const frame = () => page.evaluate(() => window.framesDrawn);
  async function still() {
    await page.waitForTimeout(200);
    const value = await frame();
    await stationaryPixels(page);
    expect(await frame()).toBe(value);
  }
  async function moving() {
    const value = await frame();
    await expect.poll(frame).toBeGreaterThan(value + 1);
  }
  await checkSelection(page, home);
  await still();
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await moving();
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await still();
  await page.evaluate(() => window.scrollTo(0, 0));
  await moving();
  for (const hidden of [true, false]) {
    await page.evaluate(hidden => {
      if (hidden) Object.defineProperty(document, 'hidden', { configurable: true, value: true });
      else delete document.hidden;
      document.dispatchEvent(new Event('visibilitychange'));
    }, hidden);
    await (hidden ? still() : moving());
  }
  await page.evaluate(() => dispatchEvent(new Event('pagehide')));
  await still();
  await page.evaluate(() => dispatchEvent(new Event('pageshow')));
  await moving();
  await page.locator('.motion').click();
  await expect(page.locator('.motion')).toContainText('Resume');
  await page.evaluate(() => {
    dispatchEvent(new Event('pagehide'));
    dispatchEvent(new Event('pageshow'));
  });
  await still();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(page.locator('.motion')).toBeHidden();
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect(page.locator('.motion')).toContainText('Resume');
  await page.setViewportSize({ width: 1100, height: 500 });
  await still();
  await page.locator('.motion').click();
  await moving();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await still();
});

test('blocked, empty, malformed and failed enhancement retains usable static links', async ({ page }) => {
  test.setTimeout(60000);
  for (const mode of ['module','data','malformed','empty','context','draw','runtime']) {
    await page.unrouteAll();
    if (mode === 'module') await page.route('**/entry.mjs', route => route.abort());
    if (['data','malformed','empty'].includes(mode)) await page.route('**/scene.json', route =>
      mode === 'data' ? route.abort() : route.fulfill({ json: { schemaVersion: 1, worlds: mode === 'empty' ? [] : [{}] } }));
    await page.addInitScript(() => {
      if (location.search === '?context') HTMLCanvasElement.prototype.getContext = () => null;
      if (location.search === '?draw') CanvasRenderingContext2D.prototype.drawImage = () => { throw Error('test'); };
    });
    await page.goto('/?' + mode, { waitUntil: 'networkidle' });
    if (mode === 'runtime') {
      await page.locator(selected).focus();
      await page.evaluate(() => {
        CanvasRenderingContext2D.prototype.drawImage = () => { throw Error('test'); };
        dispatchEvent(new Event('resize'));
      });
      await expect(page.locator('.hero .primary')).toBeFocused();
    }
    await expect(page.locator('.sky img')).toBeVisible();
    await expect(page.locator('.chart')).toHaveCount(0);
    if (mode === 'module') await scan(page);
    await expect(page.locator('.work-title a').last()).toHaveAttribute('href', home.path);
    await page.locator('.hero .primary').click();
    await page.locator('.work-head a').click();
    await expect(page).toHaveURL('/projects/');
  }
});

test('enforced policy permits the real chart without third-party or eager downloads', async ({ page, baseURL }) => {
  const unexpected = [];
  page.on('request', r => {
    if (!r.url().startsWith(baseURL + '/') || /\.(png|pdf)/.test(r.url())) unexpected.push(r.url());
  });
  await page.addInitScript(() => {
    window.blocked = [];
    document.addEventListener('securitypolicyviolation', e => window.blocked.push(e.effectiveDirective));
  });
  await page.goto('/');
  await checkSelection(page, home);
  await page.locator('.world').nth(1).tap();
  await page.keyboard.press('Escape');
  await checkSelection(page, real[1]);
  await page.setViewportSize({ width: 320, height: 740 });
  await expect(page.locator('.reset')).toBeVisible();
  expect(await page.evaluate(() => window.blocked)).toEqual([]);
  expect(unexpected).toEqual([]);
  await scan(page);
});

async function stationaryPixels(page) {
  const canvas = page.locator('.sky canvas');
  await canvas.evaluate(c => { window.still = c.toDataURL(); });
  await page.waitForTimeout(260);
  expect(await canvas.evaluate(c => window.still === c.toDataURL())).toBe(true);
}

test('without visibility observation the enhanced chart stays stationary', async ({ page }) => {
  await page.addInitScript(() => { window.IntersectionObserver = undefined; });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  await checkSelection(page, home);
  await expect(page.locator('.motion')).toBeHidden();
  await stationaryPixels(page);
});

test('foreground pixels change without moving controls, focus or identity', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  await checkSelection(page, home);
  await page.locator(selected).focus();
  const state = () => page.evaluate(() => [
    location.href, document.activeElement.outerHTML, document.body.innerText,
    ...Array.from(document.querySelectorAll('button, a, .creator'), el =>
      [el.outerHTML, el.getBoundingClientRect().toJSON()])
  ]);
  await page.locator('.stage').hover({ position: { x: 7, y: 7 } });
  const before = await state();
  const canvas = page.locator('.sky canvas');
  await canvas.evaluate(c => { window.first = c.toDataURL(); });
  await expect.poll(() => canvas.evaluate(c => window.first !== c.toDataURL())).toBe(true);
  expect(await state()).toEqual(before);
  await page.locator('.motion').tap();
  await page.locator('.world[aria-pressed=false]').first().click();
  await page.locator('.selection .dismiss').tap();
  await expect(page.locator('.motion')).toHaveText('Resume motion');
  await stationaryPixels(page);
});

test('seeded layers change in distinct regions and reuse planet textures', async ({ page }) => {
  await page.goto('/');
  await checkSelection(page, home);
  const result = await page.evaluate(async () => {
    const { renderer, orbits, glint } = await import('/observatory/render.mjs');
    const layout = { width: 600, height: 400, star: { x: 300, y: 190 } };
    const worlds = [17, 41].map((seed, i) => {
      const x = i ? 498 : 102, y = i ? 240 : 108;
      return { x, y, left: x - 55, top: y - 55, width: 110, height: 110, radius: 26,
        rx: 200, ry: 110, world: { id: String(i), visual: {
          seed, palette: ['#081120', '#83ecdc'], orbitGroup: 1 } } };
    });
    let writes = 0;
    const proto = CanvasRenderingContext2D.prototype;
    const put = proto.putImageData;
    proto.putImageData = function (...args) { writes++; return put.apply(this, args); };
    function create() {
      const canvas = document.createElement('canvas');
      const draw = renderer(canvas);
      return time => {
        draw(layout, worlds, '0', 1, time);
        return canvas.getContext('2d').getImageData(0, 0, 600, 400).data;
      };
    }
    const frame = create();
    const a = frame(1500), b = frame(4500);
    const counts = { core: 0, corona: 0, sky: 0, surface: 0, halo: 0, other: 0 };
    for (let i = 0; i < a.length; i += 4) {
      // Compare visible green over black, including changes in opacity.
      if (Math.abs(a[i+1] * a[i+3] - b[i+1] * b[i+3]) < 5 * 255) continue;
      const x = i / 4 % 600, y = Math.floor(i / 2400);
      const sun = Math.hypot(x - 300, y - 190);
      const [one, two] = worlds.map(w => Math.hypot(x - w.x, y - w.y));
      if (sun < 24) counts.core++;
      if (sun > 31 && sun < 75) counts.corona++;
      if (sun > 120 && Math.min(one, two) > 80) counts.sky++;
      if (two < 22) counts.surface++;
      if (one > 36 && one < 41) counts.halo++;
      if (two > 36 && two < 41) counts.other++;
    }
    const track = orbits(600,400)[3];
    function light(pixels, time) {
      const [dx, dy] = glint(track, time);
      const i = (Math.floor(190 + dy) * 600 + Math.floor(300 + dx)) * 4;
      return pixels[i + 1] * pixels[i + 3] / 255;
    }
    const travel = [light(a, 1500) - light(b, 1500), light(b, 4500) - light(a, 4500)];
    const same = pixels => a.every((v, i) => v === pixels[i]);
    return { ...counts, travel, repeat: same(frame(1500)), writes, seeded: same(create()(1500)) };
  });
  expect(result).toMatchObject({ core: 0, other: 0, repeat: true, seeded: true, writes: 2 });
  for (const change of result.travel) expect(change).toBeGreaterThan(100);
  expect(result.corona).toBeGreaterThan(1000);
  expect(result.sky).toBeGreaterThan(10);
  expect(result.sky).toBeLessThan(2000);
  expect(result.surface).toBeGreaterThan(20);
  expect(result.halo).toBeGreaterThan(100);
});

const years = ['1990s','2000s','2010s','2020s','Today'];
const choose = (page, name) => page.locator('.years').getByRole('button', { name, exact: true });

test('all eras keep labels, controls and dialogs accessible at real breakpoints', async ({ page }) => {
  test.setTimeout(180000);
  await instrument(page);
  await page.goto('/?era=1990s');
  for (const year of years) {
    await choose(page, year).click();
    await expect(page.locator('body')).toHaveAttribute('data-era', year);
    await expect(page.locator('.years [aria-pressed=true]')).toHaveText(year);
    await expect(page.locator('.invite')).toBeHidden();
    if (year === 'Today') {
      await expect(page.locator('.review a')).toHaveText(['Ambient motion · PR #15','Orbit lights · PR #16']);
      for (const [i, pr] of [15,16].entries()) {
        await expect(page.locator('.review a').nth(i)).toHaveAttribute('href',
          'https://github.com/tborkholder/the-observatory/pull/' + pr);
      }
    } else await expect(page.locator('.review')).toBeHidden();
    await expect(page.locator('.story')).toBeVisible();
    await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', 'https://theborkholder.com/');
    for (const width of [320,390,768,829,1024,1440]) {
      await page.setViewportSize({ width, height: 844 });
      await geometry(page);
      // Sample visibility and boxes together. ResizeObserver can repaginate
      // the chart between a locator query and its subsequent evaluation.
      const small = await page.locator('a, button, input').evaluateAll(items =>
        items.filter(el => {
          if (!el.getClientRects().length || getComputedStyle(el).visibility === 'hidden') return false;
          const r = el.getBoundingClientRect();
          return r.width < 44 || r.height < 44 || r.left < -1 || r.right > innerWidth + 1 ||
            el.scrollWidth > el.clientWidth + 1;
        }).map(el => el.textContent));
      expect(small, year + ' at ' + width).toEqual([]);
      await expect.poll(() => page.evaluate(() => {
        const shown = [...document.querySelectorAll('.world')].filter(b => b.style.visibility === 'visible');
        return document.querySelector('.paging').hidden === (shown.length === 3);
      })).toBe(true);
    }
    await scan(page);
    await page.locator(selected).focus();
    await page.keyboard.press('Space');
    const panel = page.locator('.selection');
    await expect(panel).toHaveAccessibleName(home.title);
    await expect(panel.locator('.dismiss')).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(panel.locator('a')).toBeFocused();
    await scan(page);
    await page.keyboard.press('Escape');
    await expect(page.locator(selected)).toBeFocused();
    await page.locator('.dev').tap();
    const inspector = page.locator('.inspector');
    await expect(inspector).toBeVisible();
    const canvas = await page.locator('canvas').evaluate(c => c.width + ' × ' + c.height);
    await expect(inspector).toContainText(canvas);
    await expect(inspector).toContainText('3 / 3');
    await expect(inspector).toContainText('system reduction');
    await scan(page);
    await inspector.locator('.dismiss').tap();
    await expect(page.locator('.dev')).toBeFocused();
  }
});

test('era changes preserve selection, pause, hashes, history and professional routes', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const world = real[1];
  await page.goto('/?tag=one&world=' + world.slug + '#main');
  await checkSelection(page, world);
  await expect(page.locator('.selection')).toBeHidden();
  await page.locator('.motion').click();
  await page.locator('.machine').tap();
  await expect(choose(page, '1990s')).toBeFocused();
  const historySize = () => page.evaluate(() => history.length);
  const count = await historySize();
  await choose(page, '1990s').tap();
  expect(await historySize()).toBe(count);
  for (const year of [...years.slice(1), ...years]) {
    await choose(page, year).tap();
    await expect(page).toHaveURL('/?tag=one&world=' + world.slug + '&era=' + year + '#main');
    await expect(page.locator('.motion')).toHaveText('Resume motion');
    await checkSelection(page, world);
  }
  await stationaryPixels(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.locator('.dev').click();
  await expect(page.locator('.inspector')).toContainText('user pause, system reduction');
  await page.keyboard.press('Escape');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect(page.locator('.motion')).toHaveText('Resume motion');
  await page.locator('.exit').click();
  await expect(page.locator('.machine')).toBeFocused();
  await expect(page).toHaveURL('/?tag=one&world=' + world.slug + '#main');
  await page.goBack();
  await expect(choose(page, 'Today')).toHaveAttribute('aria-pressed','true');
  await page.goForward();
  await expect(page.locator('.timeline')).toBeHidden();
  await page.goBack();
  await page.reload();
  await checkSelection(page, world);
  await expect(page.locator('.story')).toBeVisible();
  await page.locator(selected).tap();
  await page.locator('.selection a').tap();
  await expect(page).toHaveURL(world.path);
  await expect(page.locator('.timeline')).toHaveCount(0);
  await page.goBack();
  await checkSelection(page, world);
  await expect(page.locator('.selection')).toBeHidden();
  await page.locator('.reset').click();
  await expect(page).toHaveURL('/?tag=one&era=Today#main');
});

test('timeline rejects ambiguous input and command field only dispatches known actions', async ({ page }) => {
  for (const value of ['today','1990s&era=1990s','%22%3E%3Cimg%3E','__proto__','%zz']) {
    await page.goto('/?era=' + value);
    await expect(page.locator('.machine')).toBeVisible();
    await expect(page.locator('.timeline')).toBeHidden();
  }
  await page.locator('.invite button').click();
  const input = page.locator('#command');
  await input.fill(' HELP ');
  await input.press('Enter');
  await expect(page.locator('.feedback')).toContainText('résumé');
  for (const value of ['//example.invalid','<img src=x>','javascript:1','help;dev']) {
    await input.fill(value);
    await page.locator('.run').tap();
    await expect(page.locator('.feedback')).toHaveText('Unknown command. Type help for the list.');
    await expect(page.locator('.terminal img')).toHaveCount(0);
  }
  await input.fill('dev');
  await input.press('Enter');
  await expect(page.locator('.inspector')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(input).toBeFocused();
  await choose(page, '2000s').tap();
  await expect(input).toBeHidden();
  await page.locator('.hero .paper').focus();
  await page.keyboard.press('Tab');
  await expect(page.locator(selected)).toBeFocused();
  await choose(page, '1990s').tap();
  await input.fill('exit');
  await page.locator('.run').tap();
  await expect(page.locator('.machine')).toBeFocused();
  for (const [value, path] of [['projects','/projects/'],[' RÉSUMÉ ','/resume/'],['contact','/contact/'],['about','/about/']]) {
    await page.goto('/?era=1990s');
    await input.fill(value);
    await input.press('Enter');
    await expect(page).toHaveURL(path);
  }
});

test('canvas loss leaves timeline, inspector and real work links independent', async ({ page }) => {
  await page.addInitScript(() => { HTMLCanvasElement.prototype.getContext = () => null; });
  await page.goto('/?era=2020s');
  await choose(page, '1990s').click();
  await expect(page.locator('.sky img')).toBeVisible();
  await expect(page.locator('.chart')).toHaveCount(0);
  await page.locator('.static-dev').tap();
  await expect(page.locator('.inspector')).toContainText('Static illustration');
  await page.keyboard.press('Escape');
  await page.locator('.work-title a').first().tap();
  await expect(page).toHaveURL(real.at(-1).path);
});

test('unsupported dialogs leave ordinary HTML without dead buttons', async ({ page }) => {
  await page.addInitScript(() => { HTMLDialogElement.prototype.showModal = undefined; });
  await page.goto('/?era=1990s', { waitUntil: 'networkidle' });
  await expect(page.locator('button:visible')).toHaveCount(0);
  await expect(page.locator('.sky img')).toBeVisible();
  await page.locator('.work-head a').click();
  await expect(page).toHaveURL('/projects/');
});

test('repeated era changes share one scheduler and preserve an active world', async ({ page }) => {
  await page.addInitScript(() => {
    const next = window.requestAnimationFrame.bind(window);
    const cancel = window.cancelAnimationFrame.bind(window);
    const pending = new Set();
    window.requestAnimationFrame = callback => {
      const id = next(t => { pending.delete(id); callback(t); });
      pending.add(id);
      return id;
    };
    window.cancelAnimationFrame = id => { pending.delete(id); cancel(id); };
    window.pending = () => pending.size;
  });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/?era=1990s');
  await checkSelection(page, home);
  const loops = () => page.evaluate(() => window.pending());
  await expect.poll(loops).toBe(1);
  await page.evaluate(() => {
    for (let i = 0; i < 3; i++) for (const control of document.querySelectorAll('.years button')) control.click();
  });
  await expect.poll(loops).toBe(1);
  await page.locator('.motion').click();
  await expect.poll(loops).toBe(0);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await choose(page, '2010s').click();
  await stationaryPixels(page);
  await expect.poll(loops).toBe(0);
  await checkSelection(page, home);
});

test('long fixture titles, paging and focus survive switches at phone width', async ({ page }) => {
  await instrument(page);
  await withCatalog(12, async (url, worlds) => {
    const world = worlds.find(w => w.slug === 'synthetic-3');
    await page.setViewportSize({ width: 320, height: 844 });
    await page.goto(url + '?world=' + world.slug + '&era=1990s');
    for (const year of years) {
      await choose(page, year).tap();
      await checkSelection(page, world);
      await geometry(page);
      await page.locator(selected).tap();
      await expect(page.locator('.selection')).toHaveAccessibleName(world.title);
      await page.keyboard.press('Escape');
      await expect(page.locator(selected)).toBeFocused();
    }
  });
});

test('history dismisses the inspector before replacing its command trigger and snapshot', async ({ page }) => {
  await page.goto('/');
  await page.locator('.machine').click();
  const input = page.locator('#command');
  const dialog = page.locator('.inspector');
  await input.fill('dev');
  await input.press('Enter');
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText('pixelated');
  await page.goBack();
  await expect(dialog).toBeHidden();
  await page.keyboard.press('Escape');
  await expect(page.locator('.machine')).toBeFocused();
  await expect(page.locator('.machine')).toBeInViewport();
  await page.locator('.dev').click();
  await expect(dialog).toContainText('animation clock');
  await expect(dialog).toContainText(await page.locator('canvas').evaluate(c => c.width + ' × ' + c.height));
  await page.goForward();
  await expect(dialog).toBeHidden();
  await expect(page.locator('.dev')).toBeFocused();
  await expect(input).toBeVisible();
  await choose(page, '2000s').click();
  await page.locator(selected).click();
  await expect(page.locator('.selection')).toBeVisible();
  await page.goBack();
  await expect(page.locator('.selection')).toBeHidden();
  await expect(page.locator(selected)).toBeFocused();
  await input.fill('dev');
  await input.press('Enter');
  await page.goForward();
  await expect(dialog).toBeHidden();
  await expect(choose(page, '2000s')).toBeFocused();
});

test('a throttled history write does not tear down a working canvas', async ({ page }) => {
  await page.goto('/');
  await checkSelection(page, home);
  await page.evaluate(() => {
    history.pushState = () => { throw new DOMException('Too many calls', 'SecurityError'); };
  });
  await page.locator('.machine').click();
  await expect(page.locator('.terminal')).toBeVisible();
  await page.locator('.world').nth(1).click();
  await checkSelection(page, real[1]);
  await page.keyboard.press('Escape');
  await expect(page.locator(selected)).toBeFocused();
  await page.evaluate(() => { delete history.pushState; });
  await choose(page, 'Today').click();
  await expect(page).toHaveURL('/?era=Today&world=' + real[1].slug);
  await page.goBack();
  await checkSelection(page, home);
  await expect(page.locator('.machine')).toBeVisible();
});

test('era history, dialogs, lifecycle and resize retain one live chart', async ({ page }) => {
  test.setTimeout(60000);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await instrument(page);
  await page.goto('/?era=1990s');
  await checkSelection(page, home);
  await page.evaluate(() => { window.original = document.querySelector('canvas'); });
  for (const [i, width] of [320,1440,390,829,768,1024].entries()) {
    if (i === 1 || i === 4) await page.locator('.motion').click();
    await choose(page, years[(i + 1) % 5]).click();
    await page.locator('.dev').click();
    await page.setViewportSize({ width, height: 844 });
    await page.goBack();
    await expect(page.locator('dialog[open]')).toHaveCount(0);
    await page.goForward();
    await page.locator(selected).click();
    await page.keyboard.press('Escape');
    await page.evaluate(() => {
      dispatchEvent(new Event('pagehide'));
      dispatchEvent(new Event('pageshow'));
    });
    await geometry(page);
    expect(await page.locator('canvas').evaluate(c => c === window.original)).toBe(true);
    await page.locator(selected).scrollIntoViewIfNeeded();
    if (i >= 1 && i < 4) {
      await expect(page.locator('.motion')).toHaveText('Resume motion');
      await stationaryPixels(page);
    } else {
      const before = await page.evaluate(() => window.framesDrawn);
      await expect.poll(() => page.evaluate(() => window.framesDrawn)).toBeGreaterThan(before + 2);
    }
  }
});
