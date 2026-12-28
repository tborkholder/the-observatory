import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import registry from '../../src/content/registry.json' with { type: 'json' };
import { projectPath } from '../../src/contracts/validate-registry.mjs';

const detail = projectPath(registry.projects[0].slug);
const paths = ['/', '/projects/', '/about/', '/ai-engineering/', '/resume/', '/contact/',
  '/behind-the-build/', ...registry.projects.map(p => projectPath(p.slug)), '/unknown/'];

test('deep links, history and navigation without JS', async ({ page }) => {
  await page.goto('/');
  await page.getByText('View projects', { exact: false }).click();
  await expect(page).toHaveURL('/projects/');
  await page.locator(`main a[href="${detail}"]`).click();
  await expect(page).toHaveURL(detail);
  await page.goBack();
  await expect(page).toHaveURL('/projects/');
  await page.goForward();
  await expect(page).toHaveURL(detail);
  await page.reload();
  await expect(page.locator('h1')).toHaveText(registry.projects[0].title);
  await page.getByText('All projects', { exact: false }).click();
  await expect(page).toHaveURL('/projects/');
  for (const path of ['/Projects/', '/missing/', '/projects/unknown/', '/404.html']) {
    expect((await page.goto(path)).status()).toBe(404);
    await expect(page.locator('h1')).toHaveText('Page not found');
  }
});

test('keyboard skip and visible focus', async ({ page }) => {
  await page.goto('/');
  await page.keyboard.press('Tab');
  await expect(page.locator('.skip')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('main')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.locator('.primary')).toBeFocused();
  await expect(page.locator('.primary')).toHaveCSS('outline-width', '3px');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL('/projects/');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await page.keyboard.press('Tab');
  await expect(page.locator('main a').first()).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(detail);
});

test('reflow and reduced motion on every page', async ({ page }) => {
  test.setTimeout(90000);
  for (const path of paths) {
    expect((await page.goto(path)).status()).toBe(path === '/unknown/' ? 404 : 200);
    expect(await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches)).toBe(true);
    expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
    for (const width of [320, 390, 768, 1024, 1440, 720]) {
      await page.setViewportSize({ width, height: 800 });
      const overflow = await page.evaluate(() => [...document.querySelectorAll('html, body, main, header, nav, footer, h1, h2, h3, p, li, a, img')]
        .filter(el => el.scrollWidth > el.clientWidth + 1 || (el.scrollHeight > el.clientHeight + 1 && ['clip','hidden'].includes(getComputedStyle(el).overflowY)) ||
          el.getBoundingClientRect().right > innerWidth + 1 || el.getBoundingClientRect().left < -1)
        .map(el => el.tagName + ' ' + el.className));
      expect(overflow, path + ' at ' + width).toEqual([]);
    }
  }
});

test.describe('touch', () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 844 } });
  test('tap through to a project', async ({ page }) => {
    await page.goto('/');
    await page.locator('.primary').tap();
    await page.locator(`main a[href="${detail}"]`).tap();
    await expect(page).toHaveURL(detail);
  });
});

test.describe('automated accessibility', () => {
  test.use({ javaScriptEnabled: true });
  test('axe WCAG A and AA rules', async ({ page }) => {
    test.setTimeout(120000);
    for (const path of paths) {
      await page.goto(path);
      const { violations } = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
      expect.soft(violations.map(v => [v.id, v.nodes.map(n => n.target)]), path).toEqual([]);
    }
  });
});
