import { defineConfig } from "@playwright/test";

const baseURL = "http://127.0.0.1:32179";

export default defineConfig({
  testDir: "./test",
  workers: 2,
  use: { baseURL, browserName: "chromium", serviceWorkers: "block" },
  projects: [
    { name: "desktop", use: { viewport: { width: 1440, height: 900 } } },
    { name: "mobile", use: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } },
  ],
  webServer: {
    command: "node node_modules/next/dist/bin/next start --hostname 127.0.0.1 --port 32179",
    url: baseURL,
    env: { NEXT_TELEMETRY_DISABLED: "1" },
    reuseExistingServer: false,
  },
});
