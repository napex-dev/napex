import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["packages/**/*.test.ts"],
    // The CLI tests start a Node process per `napex` call, several in one test. Alone that takes about a second;
    // in a full run every test file competes for the cores and the same test takes 6s or more, past the 5s default.
    testTimeout: 30_000,
    // Tests never write into the real user cache folder.
    env: { NAPEX_CACHE_DIR: mkdtempSync(join(tmpdir(), "napex-test-cache-")) },
  },
});
