import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 60_000,
  forbidOnly: !!process.env.CI,
  // Without motion the 3D room is a picture, so tests don't depend on a graphics chip.
  use: { baseURL: 'http://localhost:3000', trace: 'retain-on-failure', contextOptions: { reducedMotion: 'reduce' } },
  projects: [{ name: 'chromium', use: devices['Desktop Chrome'] }],
  // Always its own server with canned AI, so tests never spend the free daily allowance.
  webServer: { command: 'npm run start', url: 'http://localhost:3000', env: { AI_MOCK: '1' }, reuseExistingServer: false },
})
