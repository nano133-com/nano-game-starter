import { defineConfig } from "vitest/config";

// The tests cover this game's money paths (test mode, a paid round), records and sign-in. The payment check itself is the
// package's (@nano133/nanoterra). No real network and no real money.
export default defineConfig({
  test: {
    include: ["test/**/*.test.ts"],
    environment: "node",
    testTimeout: 30_000,
    hookTimeout: 60_000,
    pool: "forks",
    maxWorkers: 2,
  },
});
