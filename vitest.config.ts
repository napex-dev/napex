import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["packages/**/*.test.ts"],
    // The CLI tests run `napex` in a process of their own, several times in one test. In a full run every test file
    // competes for the cores, and on a slow CI machine such a test can pass the 5s default.
    testTimeout: 30_000,
    // Tests never write into the real user cache folder.
    env: { NAPEX_CACHE_DIR: mkdtempSync(join(tmpdir(), "napex-test-cache-")) },
  },
});
