import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";
import tsconfigPaths from "vite-tsconfig-paths";

// Live HTTP tests of the auth API (T-03) against a RUNNING app and the real Supabase project.
// Start the app first:  npm run build && npm run start   (or npm run dev), then:  npm run test:api
// Base URL: API_BASE_URL (default http://localhost:3000). Not run in CI (needs secrets).
// Same setup as vitest.db.config.mts; only the test files differ.
export default defineConfig({
  plugins: [tsconfigPaths()],
  resolve: {
    alias: {
      "server-only": fileURLToPath(new URL("./tests/stubs/server-only.ts", import.meta.url)),
    },
  },
  test: {
    environment: "node",
    include: ["tests/api/**/*.test.ts"],
    setupFiles: ["tests/db/load-env.ts"],
    fileParallelism: false,
    testTimeout: 90_000,
    hookTimeout: 90_000,
  },
});
