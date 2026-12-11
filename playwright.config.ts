import { defineConfig, devices } from '@playwright/test';
import { env } from './src/config/env';

/**
 * Projects
 *  - api       → HTTP-only tests, no browser (fast feedback, runs first in CI)
 *  - setup     → signs in once and stores the session for read-only UI specs
 *  - chromium  → UI tests on every PR (sharded in CI)
 *  - firefox / webkit → cross-browser run, nightly (see .github/workflows/nightly.yml)
 *
 * Tags
 *  - @smoke      → critical path, can be run alone with `npm run test:smoke`
 *  - @quarantine → known-flaky; excluded from the blocking run and executed in a
 *                  separate non-blocking CI job until fixed (see docs/flaky-tests.md)
 */
const runQuarantine = !!process.env.QUARANTINE;
const browserChannel = process.env.PW_CHANNEL; // e.g. "chrome" to use an installed Google Chrome

const uiProject = (name: string, device: (typeof devices)[string]) => ({
  name,
  testMatch: /ui\/.*\.spec\.ts/,
  dependencies: ['setup'],
  use: { ...device, ...(name === 'chromium' && browserChannel ? { channel: browserChannel } : {}) },
});

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: env.isCI,
  retries: env.isCI ? 2 : 0,
  workers: env.isCI ? '50%' : undefined,
  timeout: 30_000,
  expect: { timeout: 5_000 },

  grep: runQuarantine ? /@quarantine/ : undefined,
  grepInvert: runQuarantine ? undefined : /@quarantine/,

  // In CI each shard writes a blob; a later job merges them into one HTML report.
  reporter: env.isCI ? [['blob'], ['github'], ['list']] : [['html', { open: 'never' }], ['list']],

  use: {
    baseURL: env.baseURL,
    testIdAttribute: 'data-testid',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },

  projects: [
    { name: 'api', testMatch: /api\/.*\.spec\.ts/ },
    {
      name: 'setup',
      testMatch: /setup\/.*\.setup\.ts/,
      use: browserChannel ? { channel: browserChannel } : {},
    },
    uiProject('chromium', devices['Desktop Chrome']),
    uiProject('firefox', devices['Desktop Firefox']),
    uiProject('webkit', devices['Desktop Safari']),
  ],

  // Boots the app under test (skipped when BASE_URL points to a deployed environment).
  webServer: process.env.BASE_URL
    ? undefined
    : {
        command: 'npm run app:start',
        url: `${env.baseURL}/api/health`,
        reuseExistingServer: !env.isCI,
        timeout: 30_000,
      },
});
