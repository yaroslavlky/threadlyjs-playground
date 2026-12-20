import { defineConfig } from '@playwright/test'

const baseURL = 'http://localhost:4173/threadlyjs-playground/'
export default defineConfig({
  testDir: './tests',
  use: { channel: 'chrome', baseURL, viewport: { width: 1280, height: 800 } },
  webServer: {
    command: 'npm run preview -- --port 4173 --strictPort',
    reuseExistingServer: !process.env.CI,
    url: baseURL,
  },
  expect: { timeout: 10000 },
})
