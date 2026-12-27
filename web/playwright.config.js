// Uji black box end-to-end: `npm run test:e2e`
// Memakai Google Chrome yang sudah terpasang (channel "chrome"), tidak mengunduh browser.
// Server dijalankan dalam mode produksi (build + server/server.js) TANPA API key Gemini.
import { defineConfig } from "@playwright/test";

const PORT = 8799;

export default defineConfig({
  testDir: "./e2e",
  timeout: 60_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 2,
  reporter: [["list"], ["json", { outputFile: "test-results/blackbox.json" }], ["html", { outputFolder: "playwright-report", open: "never" }]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    channel: "chrome",
    headless: true,
    viewport: { width: 1440, height: 900 },
    locale: "id-ID",
  },
  webServer: {
    command: "npm run build && node server/server.js",
    url: `http://localhost:${PORT}/api/status`,
    reuseExistingServer: false,
    timeout: 120_000,
    env: { PORT: String(PORT), GEMINI_API_KEY: "" },
  },
});
