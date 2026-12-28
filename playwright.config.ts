import { defineConfig, devices } from "@playwright/test";
const chrome = process.env.CHROME_PATH ? { launchOptions: { executablePath: process.env.CHROME_PATH } } : {};
/** Runs against a production build with a throw-away PGlite database. Run `npm run build` first. */
export default defineConfig({
  testDir: "tests/e2e", timeout: 60_000, workers: 1, reporter: [["list"]], use: { baseURL: "http://localhost:3100", trace: "retain-on-failure", ...chrome },
  projects: [{ name: "desktop", use: { ...devices["Desktop Chrome"], ...chrome } }, { name: "mobile", use: { ...devices["Pixel 7"], ...chrome }, testMatch: /navigation/ }],
  webServer: { command: "npx next start -p 3100", url: "http://localhost:3100/api/health", env: { PGLITE_DIR: "memory", DATABASE_URL: process.env.E2E_DATABASE_URL ?? "" }, reuseExistingServer: false },
});
