import { defineConfig } from "@playwright/test"

// Uses the Chrome already on this computer, so nothing is downloaded.
export default defineConfig({
  testDir: "tests",
  testMatch: "*.e2e.ts",
  // Every test opens its own page, so they can run at the same time.
  fullyParallel: true,
  workers: process.env.WORKERS ? Number(process.env.WORKERS) : "50%",
  expect: { timeout: 3_000 },
  use: { actionTimeout: 5_000, baseURL: "http://localhost:4180", channel: "chrome", viewport: { width: 393, height: 852 } },
  webServer: {
    // The test build includes /dev and the situations. The live build doesn't.
    command: "npx vite build --mode test --outDir dist-test && npx vite preview --outDir dist-test --port 4180 --strictPort",
    url: "http://localhost:4180",
    // REUSE=1 runs several test files side by side against one server.
    reuseExistingServer: !!process.env.REUSE,
  },
})
