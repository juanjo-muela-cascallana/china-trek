import { defineConfig, devices } from '@playwright/test'

const live = process.env.E2E_BASE_URL
export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 120_000,
  expect: { timeout: 15_000 },
  retries: 1,
  workers: 1,
  globalSetup: './tests/e2e/global-setup.ts',
  globalTeardown: './tests/e2e/global-teardown.ts',
  reporter: [['list']],
  use: {
    baseURL: live ?? 'http://localhost:4173/china-trek/',
    trace: 'retain-on-failure',
    serviceWorkers: 'block',
  },
  projects: [
    { name: 'mobile-chrome', use: { ...devices['Pixel 7'] } },
    { name: 'mobile-safari', use: { ...devices['iPhone 15'] }, testMatch: /smoke/ },
  ],
  webServer: live
    ? undefined
    : { command: 'npm run build && npx vite preview --port 4173 --strictPort', url: 'http://localhost:4173/china-trek/', reuseExistingServer: true, timeout: 180_000 },
})
