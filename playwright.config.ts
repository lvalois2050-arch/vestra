import { defineConfig } from '@playwright/test';
const common = { viewport: { width: 440, height: 956 }, deviceScaleFactor: 3, hasTouch: true, locale: 'es-MX', timezoneId: 'America/Chihuahua', acceptDownloads: true, actionTimeout: 10000, navigationTimeout: 20000 } as const;
export default defineConfig({
  testDir: 'e2e', timeout: 180000, workers: 2, retries: 0, reporter: [['list']],
  projects: [
    { name: 'chrome', use: { ...common, browserName: 'chromium', launchOptions: process.env.CI ? {} : { executablePath: '/usr/bin/google-chrome' } } },
    ...(process.env.CI ? [{ name: 'safari', use: { ...common, browserName: 'webkit' as const, isMobile: true } }] : []),
  ],
});
