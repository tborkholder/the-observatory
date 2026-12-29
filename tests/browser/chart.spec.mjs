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
        else {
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
  await expect(page.locator('.summary')).toHaveText(home.summary);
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
  await scan(page);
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
    await expect(page.locator('main')).toContainText('No project case studies');
  });
});

test('all published worlds retain selection, fit and open their canonical stories', async ({ page }) => {
  test.setTimeout(90000);
  await instrument(page);
  await page.goto('/');
  await checkSelection(page, home);
  const next = page.getByRole('button', { name: 'Next', exact: true });
  for (const width of [320,390,768,1024,1440]) {
    await page.setViewportSize({ width, height: 800 });
    await next.focus();
    for (const world of [...real.slice(1), home]) {
      await page.keyboard.press('Enter');
      await checkSelection(page, world);
      await geometry(page);
      await expect(next).toBeFocused();
      expect(new URL(page.url()).searchParams.get('world')).toBe(world.slug);
    }
  }
  await expect(page.locator('.world:visible')).toHaveCount(real.length);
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
      await page.locator('.next').focus();
      for (const world of worlds) {
        await page.keyboard.press('Enter');
        await checkSelection(page, world);
        await expect(page.locator('.next')).toBeFocused();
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
    await expect(page.locator('.reset')).toBeDisabled();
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
    await first.click();
    await expect(page).toHaveURL(url + '?tag=one&world=' + other.slug + '#main');
    expect(await length()).toBe(before + 1);
    await page.locator(selected).focus();
    await page.setViewportSize({ width: 320, height: 700 });
    await expect(page.locator(selected)).toBeFocused();
    expect(await length()).toBe(before + 1);
    await page.reload();
    await checkSelection(page, other);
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
    await page.waitForTimeout(180);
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
    await expect(page.locator('.worlds a').first()).toHaveAttribute('href', home.path);
    await page.locator('.hero .primary').click();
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
  await page.locator('.next').tap();
  await checkSelection(page, real[1]);
  await page.setViewportSize({ width: 320, height: 740 });
  await expect(page.locator('.reset')).toBeVisible();
  expect(await page.evaluate(() => window.blocked)).toEqual([]);
  expect(unexpected).toEqual([]);
  await scan(page);
});
