import { defineConfig } from '@playwright/test';

const e2ePort = process.env.E2E_PORT ?? '3000';
const e2eBaseUrl = `http://127.0.0.1:${e2ePort}`;
const isDevServerMode = process.env.E2E_SERVER_MODE === 'dev';
const webServerCommand = isDevServerMode
  ? `pnpm dev --hostname 127.0.0.1 --port ${e2ePort}`
  : `pnpm start --hostname 127.0.0.1 --port ${e2ePort}`;

export default defineConfig({
  testDir: './tests/e2e',
  timeout: 30_000,
  fullyParallel: true,
  use: {
    baseURL: e2eBaseUrl,
    trace: 'on-first-retry',
    video: 'on-first-retry',
  },
  projects: [
    {
      name: 'chrome-public',
      testIgnore: '**/finance/**',
      use: {
        browserName: 'chromium',
        channel: 'chrome',
      },
    },
  ],
  webServer: {
    command: webServerCommand,
    env: {
      E2E_DISABLE_EXTERNAL_SCRIPTS: 'true',
      E2E_FIXTURE_SCENARIO_OVERRIDE: 'true',
    },
    url: e2eBaseUrl,
    reuseExistingServer:
      !process.env.CI && process.env.E2E_REUSE_SERVER === '1',
    timeout: 120_000,
  },
});
