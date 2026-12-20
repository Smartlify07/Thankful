import { defineConfig, devices } from '@playwright/test'

const PORT = 4311

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: false,
  workers: 1,
  timeout: 60_000,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: 'on-first-retry',
    serviceWorkers: 'block',
    launchOptions: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH
      ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH }
      : undefined,
  },
  projects: [
    {
      name: 'desktop',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1440, height: 900 },
      },
    },
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
  ],
  webServer: {
    command: 'node scripts/e2e-server.mjs',
    url: `http://localhost:${PORT}`,
    reuseExistingServer: false,
    timeout: 240_000,
    // The e2e run pays with the simulated Paystack; no Paystack key is needed.
    // Mail is mocked too: magic links land in .mail-outbox and the tests read them.
    env: {
      ...process.env,
      PAYSTACK_MOCK: '1',
      MAIL_MOCK: '1',
      // Repeated e2e runs share one IP and one database for an hour.
      MAGIC_LINK_IP_RATE_MAX: '1000',
    },
  },
})
