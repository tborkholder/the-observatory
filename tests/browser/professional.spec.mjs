import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { pages, aiEngineeringAdditionalAction as ai } from '../../src/content/site.mjs';
import { reviewedResume as pdf } from '../../src/content/resume.mjs';

function checkBytes(bytes) {
  expect(bytes.length).toBe(pdf.bytes);
  expect(createHash('sha256').update(bytes).digest('hex')).toBe(pdf.sha256);
}

test('professional paths expose exact content and native actions without scripts or prefetch', async ({ page, baseURL }) => {
  const unexpected = [];
  page.on('request', r => {
    if (!r.url().startsWith(baseURL + '/') || r.url().endsWith('.pdf')) unexpected.push(r.url());
  });
  await page.goto('/ai-engineering/');
  await page.getByRole('link', { name: ai.label }).click();
  await expect(page).toHaveURL(ai.href);
  for (const [path, p] of Object.entries(pages)) {
    await page.goto(path);
    await expect(page).toHaveTitle(p.title + ' · Travis Borkholder');
    await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', p.description);
    await expect(page.locator('h1')).toHaveText(p.title);
    await expect(page.locator('.study-summary')).toHaveText(p.intro);
    await expect(page.locator('h2')).toHaveText(p.sections.map(s => s.heading));
    await expect(page.locator('main section p')).toHaveText(p.sections.flatMap(s => s.paragraphs));
    await expect(page.locator('main li')).toHaveText(p.sections.flatMap(s => s.items));
    const links = [...p.actions, ...p.sections.flatMap(s => s.links)];
    await expect(page.locator('main a')).toHaveText(links.map(a => a.label));
    expect(await page.locator('main a').evaluateAll(nodes => nodes.map(a => a.getAttribute('href'))))
      .toEqual(links.map(a => a.href));
    await expect(page.locator('main .primary')).toHaveCount(1);
    await expect(page.locator('script, embed, iframe, object, form, main :is(p, ul, ol, .links):empty')).toHaveCount(0);
    await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');
    await page.keyboard.press('Tab');
    await expect(page.locator('main .primary')).toBeFocused();
    await expect(page.locator('main .primary')).toHaveCSS('outline-width', '3px');
  }
  expect(unexpected).toEqual([]);
});

test('direct resume response has exact bytes, MIME and preview headers', async ({ request }) => {
  const response = await request.get(pdf.href);
  expect(response.status()).toBe(200);
  expect(response.headers()).toMatchObject({
    'content-type': pdf.mediaType, 'content-length': String(pdf.bytes), 'x-robots-tag': 'noindex, nofollow',
    'x-content-type-options': 'nosniff', 'cache-control': 'no-store'
  });
  checkBytes(await response.body());
  for (const path of ['/' + pdf.sourcePath, '/resume/other.pdf', '/private.pdf', pdf.href + '/']) {
    expect((await request.get(path)).status()).toBe(404);
  }
});

for (const mobile of [false, true]) test.describe(mobile ? 'mobile' : 'keyboard', () => {
  test.use({ hasTouch: mobile, viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 } });
  test('native PDF download without JS', async ({ page }) => {
    await page.goto('/resume/');
    const link = page.getByRole('link', { name: pages['/resume/'].actions[0].label, exact: true });
    await expect(link).toHaveAttribute('download', pdf.downloadName);
    await expect(link).toHaveAttribute('type', pdf.mediaType);
    await expect(link).toHaveAccessibleDescription(pdf.label);
    const [download] = await Promise.all([page.waitForEvent('download'), mobile ? link.tap() : link.press('Enter')]);
    expect(await download.failure()).toBeNull();
    expect(download.suggestedFilename()).toBe(pdf.downloadName);
    checkBytes(readFileSync(await download.path()));
    await expect(page).toHaveURL('/resume/');
    await page.locator('main a[href="/contact/"]').click();
    await expect(page).toHaveURL('/contact/');
  });
});
