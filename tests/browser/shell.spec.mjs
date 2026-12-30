import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import registry from '../../src/content/registry.json' with { type: 'json' };
import studies from '../../src/content/studies.json' with { type: 'json' };
import copy from '../../src/content/publicCopy.json' with { type: 'json' };
import { projectPath } from '../../src/contracts/validate-registry.mjs';

const detail = projectPath(registry.projects[0].slug);
const paths = ['/', '/projects/', '/about/', '/ai-engineering/', '/resume/', '/contact/',
  '/behind-the-build/', ...registry.projects.map(p => projectPath(p.slug)), '/unknown/'];

test('deep links, history and navigation without JS', async ({ page }) => {
  await page.goto('/');
  await page.getByText('Explore projects', { exact: false }).click();
  await expect(page).toHaveURL('/#work');
  await page.locator('.work-head a').click();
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

test('AI collection and every story expose approved content and provenance without scripts', async ({ page }) => {
  test.setTimeout(60000);
  await page.goto('/ai-engineering/');
  const ai = copy.aiEngineering;
  await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', ai.description);
  await expect(page.locator('.collection-intro')).toHaveText(ai.paragraphs);
  await expect(page.locator('.collection h2')).toHaveText([ai.assistedHeading, ai.integratedHeading]);
  await expect(page.locator('.collection').last()).toContainText(ai.integratedEmpty);
  const assisted = registry.projects.filter(p => p.tags.includes('AI-assisted development') && p.category !== 'ai-engineering');
  await expect(page.locator('.collection a')).toHaveText(assisted.map(p => p.title));
  for (const p of assisted) {
    await page.locator(`.collection a[href="${projectPath(p.slug)}"]`).click();
    await expect(page).toHaveURL(projectPath(p.slug));
    await page.goBack();
  }
  for (const p of registry.projects) {
    await page.goto(projectPath(p.slug));
    await expect(page.locator('.study h1')).toHaveText(p.title);
    await expect(page.locator('.study-summary')).toHaveText(p.summary);
    await expect(page.locator('.study-role')).toContainText(p.role);
    await expect(page.locator('.tags li')).toHaveText(p.tags);
    await expect(page.locator('.narrative h2')).toHaveText(Object.values(copy.studyHeadings));
    await expect(page.locator('.narrative p')).toHaveText(Object.keys(copy.studyHeadings).map(k => studies[p.id][k]));
    await expect(page.locator('.study .links a')).toHaveText(p.links.map(l => l.label));
    await expect(page.locator('.evidence li')).toHaveCount(p.evidence.length);
    for (const [i, evidence] of p.evidence.entries()) {
      const item = page.locator('.evidence li').nth(i);
      await expect(item.locator('strong')).toHaveText(copy.evidenceLabels[evidence.basis]);
      await expect(item.locator('p')).toHaveText(evidence.claim);
      await expect(item.locator('span')).toHaveText(evidence.versionOrDate);
      if (evidence.source) {
        await expect(item.locator('a')).toHaveAttribute('href', evidence.source);
        await expect(item.locator('a')).toHaveAccessibleName('View evidence ' + evidence.claim);
      } else await expect(item.locator('a')).toHaveCount(0);
    }
    if (!p.links.length) await expect(page.locator('.study a')).toHaveCount(1);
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
  await expect(page).toHaveURL('/#work');
  await page.keyboard.press('Tab');
  await expect(page.locator('.work-head a')).toBeFocused();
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
      const small = await page.locator('a:visible').evaluateAll(links => links.filter(a => {
        const rect = a.getBoundingClientRect();
        return rect.width < 44 || rect.height < 44;
      }).map(a => a.textContent));
      expect(small, path + ' at ' + width).toEqual([]);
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
    await page.locator(`.work-title a[href="${detail}"]`).tap();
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

test('canonical sharing metadata, landmarks and error exclusions without scripts', async ({ page }) => {
  for (const path of paths) {
    await page.goto(path + '?world=galaxy-engine');
    for (const tag of ['header', 'nav', 'main', 'h1', 'footer']) await expect(page.locator(tag)).toHaveCount(1);
    await expect(page.locator('link[rel=icon]')).toHaveAttribute('href', '/planet.svg');
    const data = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll('meta[content]')]
      .map(m => [m.name || m.getAttribute('property'), m.content])));
    if (path === '/unknown/') {
      expect(data.robots).toContain('noindex');
      await expect(page.locator('link[rel=canonical], meta[property^="og:"], meta[name^="twitter:"]')).toHaveCount(0);
      continue;
    }
    const url = 'https://theborkholder.com' + path;
    await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', url);
    expect(data.robots).toBeUndefined();
    expect(data['og:url']).toBe(url);
    expect(data['og:type']).toBe('website');
    expect(data['og:site_name']).toBe('The Observatory');
    expect(data['twitter:card']).toBe('summary_large_image');
    for (const prefix of ['og:', 'twitter:']) {
      expect(data[prefix + 'title']).toBe(await page.title());
      expect(data[prefix + 'description']).toBe(data.description);
      expect(data[prefix + 'image']).toBe('https://theborkholder.com/observatory.png');
      expect(data[prefix + 'image:alt']).toBe('The Observatory by Travis Borkholder. I build systems. And worlds. A blue ringed planet against a starry sky.');
    }
  }
});

test('one aligned brand on every route, keyboard return and name-only hover', async ({ page }) => {
  test.setTimeout(90000);
  const brand = page.getByRole('link', { name: 'The Observatory', exact: true }).and(page.locator('header a'));
  for (const path of paths) {
    await page.goto(path + '?review=1');
    await expect(page.locator('header .brand')).toHaveCount(1);
    await expect(brand).toHaveAttribute('href', '/');
    await expect(brand.locator('[aria-hidden=true]')).toHaveText('✦');
    await page.mouse.move(0, 0);
    await expect(brand).toHaveCSS('text-decoration-line', 'none');
    for (const width of [320, 390, 768, 829, 1024, 1440]) {
      await page.setViewportSize({ width, height: 850 });
      const aligned = await brand.evaluate(a => {
        const [icon, label] = [...a.children].map(el => el.getBoundingClientRect());
        const box = a.getBoundingClientRect();
        return box.width >= 44 && box.height >= 44 && box.left >= 0 && box.right <= innerWidth &&
          icon.right < label.left && label.right <= box.right + 1 && label.height < 40 &&
          Math.abs(icon.top + icon.height / 2 - label.top - label.height / 2) < 1;
      });
      expect(aligned, path + ' at ' + width).toBe(true);
    }
    await brand.hover();
    await expect(brand).toHaveCSS('text-decoration-line', 'none');
    await expect(brand.locator('[aria-hidden]')).toHaveCSS('text-decoration-line', 'none');
    await expect(brand.locator('span').last()).toHaveCSS('text-decoration-line', 'underline');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await expect(brand).toBeFocused();
    await expect(brand).toHaveCSS('outline-width', '3px');
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL('/');
    await page.goto(path + '?click=1');
    await brand.click();
    await expect(page).toHaveURL('/');
  }
});

test.describe('brand touch', () => {
  test.use({ hasTouch: true, viewport: { width: 320, height: 740 } });
  test('tap the mark to return home from every route', async ({ page }) => {
    for (const path of paths) {
      await page.goto(path + '?tap=1');
      await page.locator('.brand [aria-hidden]').tap();
      await expect(page).toHaveURL('/');
    }
  });
});

test('a direct era request without scripts retains all work and no dead controls', async ({ page }) => {
  await page.goto('/?era=1990s');
  await expect(page.locator('button:visible, input:visible, dialog:visible')).toHaveCount(0);
  await expect(page.locator('.sky img')).toBeVisible();
  const titles = page.locator('.work-title h3 a');
  await expect(titles).toHaveText(['Customer Dashboard Platform','Galaxy Engine','The Observatory']);
  await expect(page.locator('.work-row').first()).toContainText('approximate firsthand comparison');
  await page.locator('.work-copy a').first().click();
  await expect(page).toHaveURL('/projects/customer-dashboard/');
});
