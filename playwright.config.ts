import { defineConfig, devices } from '@playwright/test'

/**
 * Browser checks against the locally running gatekeeper and backend (see README, Browser checks). Always
 * Playwright's own Chromium with no profile, never the owner's browser.
 */
export default defineConfig({
  testDir: 'e2e',
  workers: 1,
  reporter: 'list',
  use: {
    baseURL: 'http://localhost:5173',
    // No traces: they would record the typed password.
    trace: 'off',
    screenshot: 'only-on-failure',
    launchOptions: {
      // Nothing leaves the machine: every host but localhost fails to resolve.
      args: ['--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost'],
    },
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:5173',
    reuseExistingServer: true,
  },
})
