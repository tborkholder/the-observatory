// Local lab only. Use the built snapshot, never a live site.
import { chromium } from 'playwright';
import { gzipSync } from 'node:zlib';
import { join } from 'node:path';
import { root, snapshot } from './artifact.mjs';

for (const [path, bytes] of snapshot(join(root, 'dist'))) {
  console.log(path, bytes.length, gzipSync(bytes).length);
}
const port = process.argv[2] ?? '4173';
if (!/^\d+$/.test(port) || Number(port) > 65535) throw Error('Expected loopback port');
const browser = await chromium.launch();
console.log('Chromium', browser.version());
try {
  for (let i = 0; i < 5; i++) {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true });
    const session = await page.context().newCDPSession(page);
    await session.send('Network.enable');
    await session.send('Network.setCacheDisabled', { cacheDisabled: true });
    await session.send('Network.emulateNetworkConditions', {
      offline: false, latency: 100, downloadThroughput: 200000, uploadThroughput: 93750
    });
    await session.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    await page.addInitScript(() => {
      const stats = window.lab = { shifts: 0, interactions: [] };
      function observe(type, record) {
        new PerformanceObserver(list => list.getEntries().forEach(record))
          .observe({ type, buffered: true, durationThreshold: 16 });
      }
      observe('largest-contentful-paint', e => stats.lcp = e.startTime);
      observe('layout-shift', e => { if (!e.hadRecentInput) stats.shifts += e.value; });
      observe('event', e => { if (e.interactionId) stats.interactions.push(e.duration); });
    });
    await page.goto('http://127.0.0.1:' + port + '/');
    await page.locator('.world[aria-pressed=true]').waitFor();
    await page.waitForTimeout(1500);
    // Exercise the same second, third, second and reset sequence through
    // the visible planets now that redundant paging controls are hidden.
    for (const index of [1, 2, 1]) {
      await page.locator('.world').nth(index).tap();
      await page.locator('.selection .dismiss').tap();
      await page.waitForTimeout(300);
    }
    await page.locator('.reset').tap();
    await page.waitForTimeout(300);
    console.log(await page.evaluate(() => ({
      load: performance.getEntriesByType('navigation')[0].loadEventEnd,
      lcp: window.lab.lcp, clsUpperBound: window.lab.shifts,
      worstEvent: window.lab.interactions.length ? Math.max(...window.lab.interactions) : null
    })));
    await page.close();
  }
} finally {
  await browser.close();
}
