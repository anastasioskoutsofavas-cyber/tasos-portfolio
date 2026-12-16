import { defineConfig, devices } from "@playwright/test";

// Browser tests run against the built static site in out/, served the way Apache will serve it.
export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  reporter: "line",
  use: { baseURL: "http://localhost:4321" },
  webServer: { command: "node scripts/serve-out.mjs 4321", url: "http://localhost:4321/", reuseExistingServer: false },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } } }],
});
