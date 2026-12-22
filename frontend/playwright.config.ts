import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'test',
  workers: 1,
  use: {
    baseURL: process.env.APP_ORIGIN ?? 'http://127.0.0.1:3001',
    channel: process.env.PLAYWRIGHT_CHANNEL,
  },
});
