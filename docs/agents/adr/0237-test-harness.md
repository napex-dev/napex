# CLI tests run isolated from the machine and mostly in one warm process

## Context

Loading the source takes longer than most command lines run, and tests must not touch real user settings, caches or registries.

## Decision

Each test file keeps one warm CLI process that evaluates main.ts afresh per command. Tests set their own home, cache folder and npm registry, work on stand-ins for destructive scripts, and allow 30 seconds per test.

## Consequences

State kept in an imported module survives between commands of one test file. A new test that reaches user settings or the network has to isolate them.

## In the code

- `packages/cli/src/invocation.ts`, `InvocationOptions.env`: Tests give their own environment, home and config folder so no real .napexrc is read.
- `packages/cli/src/commands/test-run/allow-gaps.test.ts`: One worker: with more, the class lines come in the order the classes finish.
- `packages/cli/test/scripts/build-package-out.test.ts`, `fakeRepo`: A stand-in for the repository holding a copy of the script, so that what a wrong run deletes is thrown away anyway.
- `packages/cli/test/scripts/build-package-out.test.ts`, `fakeRepo`: Enough for the build to get as far as deleting --out.
- `packages/cli/test/scripts/build-package-out.test.ts`, `build`: The build itself fails in the stand-in, which has no packages: only what happens to --out is looked at.
- `packages/cli/src/commands/cache-clear.test.ts`, `sfdx.dir`: The real path, as the CLI sees its working folder.
- `packages/project/src/check/gapscan.test.ts`, `CLASSES`: The static gap scan (docs/explanation/design/language.md). Invented members (`madeUp...`) stand for what Napex lacks, so a new standard library method breaks no test here.
- `packages/cli/test/scripts/release.test.ts`, `publish.home`: A home of its own: no token or setting of the machine reaches this npm, so nothing can go to the real registry.
- `vitest.config.ts`, `test.testTimeout`: The CLI tests run `napex` in a process of their own, several times in one test. In a full run every test file competes for the cores, and on a slow CI machine such a test can pass the 5s default.
- `vitest.config.ts`, `test.maxWorkers`: Many tests start `napex` processes with workers of their own. With a worker for every core a full run took 7.9 GB and 29 processes; with a third it takes 4.9 GB.
- `packages/cli/test/repo-script.ts`, `cleanEnv`: The scripts take the machine's full-run turn, which the test run that starts them holds.
- `vitest.config.ts`, `alone`: Vitest matches paths written with `/`. With the `\` of Windows a file that mocks a module runs among the shared ones, where the real module is already loaded.
- `packages/project/src/open/machine-lock.test.ts`, `holding`: The timer keeps `done`, and with it the lock: a promise nothing can settle is collected, and the lock's database closes with it.
- `vitest.config.ts`, `test.env`: Tests never write into the real user cache folder.
