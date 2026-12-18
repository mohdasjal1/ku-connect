import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import tsconfigPaths from "vite-tsconfig-paths";

export default defineConfig({
  plugins: [tsconfigPaths(), react()],
  resolve: {
    alias: {
      "server-only": fileURLToPath(new URL("./tests/stubs/server-only.ts", import.meta.url)),
    },
  },
  test: {
    environment: "jsdom",
    include: ["src/**/*.test.{ts,tsx}", "tests/unit/**/*.test.{ts,tsx}"],
    // Playwright specs (tests/e2e) and live tests (tests/db, tests/api) run separately.
    exclude: ["node_modules", ".next", "tests/e2e/**", "tests/db/**", "tests/api/**"],
    // Unmount React Testing Library renders after each test (no globals, so RTL cannot do it itself).
    setupFiles: ["tests/unit/setup.ts"],
  },
});
