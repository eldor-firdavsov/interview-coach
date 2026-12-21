import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 60_000,
  forbidOnly: !!process.env.CI,
  use: { baseURL: 'http://localhost:3000', trace: 'retain-on-failure' },
  projects: [{ name: 'chromium', use: devices['Desktop Chrome'] }],
  // Always its own server with canned AI, so tests never spend the free daily allowance.
  webServer: { command: 'npm run start', url: 'http://localhost:3000', env: { AI_MOCK: '1' }, reuseExistingServer: false },
})
