import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  testMatch: "**/*.spec.js",
  fullyParallel: false,
  workers: 1,
  timeout: 20_000,
  reporter: "list",
  use: {
    browserName: "chromium",
    headless: true,
  },
});
