import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './test/e2e',
  outputDir: './test-results/playwright',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 45000,
  expect: {
    timeout: 7000,
  },
  reporter: [
    ['list'],
    [
      'html',
      {
        outputFolder: './test-results/html-report',
        open: 'never',
      },
    ],
  ],
  use: {
    baseURL: 'http://127.0.0.1:5173',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
      },
    },
  ],
  webServer: [
    {
      command: 'node test/run-test-backend.mjs',
      url: 'http://127.0.0.1:5000/api/health',
      reuseExistingServer: false,
      timeout: 120000,
    },
    {
      command:
        'npm run dev --workspace=client -- --host 127.0.0.1 --port 5173',
      url: 'http://127.0.0.1:5173',
      reuseExistingServer: false,
      timeout: 120000,
      env: {
        VITE_API_URL: 'http://127.0.0.1:5000/api',
      },
    },
  ],
});
