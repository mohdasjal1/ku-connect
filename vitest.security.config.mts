import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";
import tsconfigPaths from "vite-tsconfig-paths";

// T-18 security and privacy suite: live HTTP checks against a RUNNING app and the real Supabase project,
// plus a secret scan of the repository and the built client bundle (needs `npm run build` first).
// Start the app first:  npm run build && npm run start, then:  npm run test:security   (API_BASE_URL, default :3000).
// Not run in CI (needs secrets and a database), like test:api and test:db.
export default defineConfig({
  plugins: [tsconfigPaths()],
  resolve: { alias: { "server-only": fileURLToPath(new URL("./tests/stubs/server-only.ts", import.meta.url)) } },
  test: {
    environment: "node",
    include: ["tests/security/**/*.test.ts"],
    setupFiles: ["tests/db/load-env.ts"],
    fileParallelism: false,
    testTimeout: 90_000,
    hookTimeout: 90_000,
  },
});
