// The test run: a worker keeps its modules between files for speed; a file that mocks a module, sets the environment or fakes the clock runs alone.
import { globSync, mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, sep } from "node:path";
import { defineConfig } from "vitest/config";

const tests = "packages/**/*.test.ts";
const alone = globSync(tests, { exclude: ["**/node_modules"] }).map((file) => file.replaceAll(sep, "/")).filter((file) => /vi\.(do)?mock\(|vi\.stubEnv|vi\.useFakeTimers|vi\.spyOn\(Date|process\.env\.\w+ =[^=]/.test(readFileSync(file, "utf8")));

export default defineConfig({
  test: {
    projects: [
      { extends: true, test: { name: "shared", include: [tests], exclude: ["**/node_modules/**", ...alone], isolate: false } },
      { extends: true, test: { name: "alone", include: alone } },
    ],
    testTimeout: 30_000,
    globalSetup: ['packages/conformance/src/local/full-test-run.ts'],
    env: { NAPEX_CACHE_DIR: mkdtempSync(join(tmpdir(), "napex-test-cache-")) },
  },
});
