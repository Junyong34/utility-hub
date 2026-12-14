import { defineConfig } from '@playwright/test';
import path from 'node:path';

import { createFinanceE2eEnvironment } from './tests/support/finance/playwright-environment.ts';

const financeEnvironment = createFinanceE2eEnvironment();
const financeSupportPath = path.resolve(process.cwd(), 'tests/support/finance');

const financePort = process.env.E2E_FINANCE_PORT ?? '3101';
const financeBaseUrl = `http://127.0.0.1:${financePort}`;
const isDevServerMode = process.env.E2E_SERVER_MODE === 'dev';
const webServerCommand = isDevServerMode
  ? `pnpm dev --hostname 127.0.0.1 --port ${financePort}`
  : `pnpm start --hostname 127.0.0.1 --port ${financePort}`;

export default defineConfig({
  testDir: './tests/e2e/finance',
  timeout: 30_000,
  fullyParallel: false,
  workers: 1,
  globalSetup: path.join(financeSupportPath, 'global-setup.ts'),
  globalTeardown: path.join(financeSupportPath, 'global-teardown.ts'),
  use: {
    baseURL: financeBaseUrl,
    trace: 'on-first-retry',
    video: 'on-first-retry',
  },
  projects: [
    {
      name: 'chrome-finance',
      use: {
        browserName: 'chromium',
        channel: 'chrome',
      },
    },
  ],
  webServer: {
    command: webServerCommand,
    env: {
      ...financeEnvironment.env,
      E2E_DISABLE_EXTERNAL_SCRIPTS: 'true',
    },
    url: financeBaseUrl,
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
