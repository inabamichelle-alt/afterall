import { defineConfig } from "@playwright/test"

// Chrome is the one already on this computer. Safari's engine (WebKit) comes from Playwright: npx playwright install webkit
export default defineConfig({
  testDir: "tests",
  testMatch: "*.e2e.ts",
  // Every test opens its own page, so they can run at the same time.
  fullyParallel: true,
  workers: process.env.WORKERS ? Number(process.env.WORKERS) : "50%",
  expect: { timeout: 3_000 },
  use: { actionTimeout: 5_000, baseURL: "http://localhost:4180", viewport: { width: 393, height: 852 } },
  projects: [
    { name: "chrome", use: { channel: "chrome" } },
    { name: "safari", use: { browserName: "webkit" } },
  ],
  webServer: {
    // The test build includes /dev and the situations. The live build doesn't.
    command: "npx vite build --mode test --outDir dist-test && npx vite preview --outDir dist-test --port 4180 --strictPort",
    url: "http://localhost:4180",
    // REUSE=1 runs several test files side by side against one server.
    reuseExistingServer: !!process.env.REUSE,
  },
})
