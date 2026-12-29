import { defineConfig } from '@playwright/test';

const baseURL = 'http://127.0.0.1:4173';
export default defineConfig({
  testDir: './tests/browser',
  webServer: { command: 'node scripts/preview.mjs', url: baseURL },
  use: { baseURL, reducedMotion: 'reduce', javaScriptEnabled: false },
  projects: ['chromium', 'firefox', 'webkit'].map(browserName => ({
    name: browserName, use: { browserName }
  }))
});
