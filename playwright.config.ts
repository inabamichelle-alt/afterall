import { defineConfig } from "@playwright/test"

// Uses the Chrome already on this computer, so nothing is downloaded.
export default defineConfig({
  testDir: "tests",
  testMatch: "*.e2e.ts",
  // Every test opens its own page, so they can run at the same time.
  fullyParallel: true,
  workers: "50%",
  use: { baseURL: "http://localhost:4180", channel: "chrome", viewport: { width: 393, height: 852 } },
  webServer: {
    command: "npx vite build && npx vite preview --port 4180 --strictPort",
    url: "http://localhost:4180",
    reuseExistingServer: false,
  },
})
