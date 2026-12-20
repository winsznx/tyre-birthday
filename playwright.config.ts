import { defineConfig, devices } from '@playwright/test';

const SITE = 'http://localhost:4321';

export default defineConfig({
  testDir: 'tests/e2e',
  forbidOnly: Boolean(process.env.CI),
  reporter: 'list',
  use: { baseURL: SITE },
  webServer: {
    command: 'npm run build && npm run preview -- --port 4321 --ignore-lock',
    url: `${SITE}/card`,
    reuseExistingServer: !process.env.CI,
  },
  projects: [
    {
      name: 'phone',
      use: { ...devices['Pixel 7'], viewport: { width: 412, height: 915 } },
    },
    {
      name: 'laptop',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1366, height: 768 } },
    },
  ],
});
