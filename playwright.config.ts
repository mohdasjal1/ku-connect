import { existsSync } from "node:fs";
import { defineConfig, devices } from "@playwright/test";

// Local runs read .env.local so the live auth flows (tests/e2e/auth.spec.ts) can run and clean up.
// CI has no .env.local: those flows are skipped and only the secret-free checks run.
if (existsSync(".env.local")) process.loadEnvFile(".env.local");

// E2E_PORT lets e2e run against its own server while a dev server holds 3000.
const PORT = Number(process.env.E2E_PORT ?? 3000);
const baseURL = `http://localhost:${PORT}`;

// E2E runs against a production build (`npm run build` first), as the Next.js testing guide recommends.
export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL,
    trace: "on-first-retry",
  },
  // Phone (390 px) and desktop (1280 px) match the approved screen references. More browsers come in T-19.
  projects: [
    { name: "phone", use: { ...devices["Desktop Chrome"], viewport: { width: 390, height: 844 } } },
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 800 } } },
  ],
  webServer: {
    command: `npx next start -p ${PORT}`,
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
