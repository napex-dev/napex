# One bundled package, a public repo without the old history, and Gaps fail a run unless allowed

Napex is to be installed from npm and used in CI (issue #401). Three choices made for that are hard to undo.

## One package

`napex` is the only package published, with the command `napex`. The workspace packages are bundled into it and stay private. Publishing them would make their exports a contract, and pre-alpha needs to break them. So third-party plugins have nothing to install yet.

### How it is built

Node does not strip types from files inside `node_modules`, so the package ships JavaScript. `npm run build:package` (`scripts/build-package.mjs`) makes and packs it:

- **The layout of the repo is kept.** Each source file becomes one JavaScript file at the same path, its types erased by Node's own `stripTypeScriptTypes`. Code that finds a file next to itself (the standard schema, the default rules, a worker's entry, the parser's source files that key the parse cache) finds it in a clone and in the package alike. Where it names a source file, it takes the extension of the file it runs from (`import.meta.url`).
- **Imports are rewritten**: `.ts` to `.js`, and `@napex/x` to the path of that package's entry. An import the package neither holds nor depends on stops the build.
- **Third-party code is a dependency, not a copy**, so it brings its own license. The package carries Napex's LICENSE and those of the code vendored in the repo.
- **A launcher in JavaScript** (`packages/cli/bin/napex.js`) takes `bin/napex`'s place. It names the Node versions that work to an older one, and starts the CLI in a process of its own with the larger call stack, which Node sets only at start.
- **What only the preview uses is optional.** `packages/preview/package.json` lists those packages as `optionalDependencies`, and the build carries them over, so a CI job can leave them out with `--omit=optional`. `napex preview` looks for them before it loads the preview, and names the missing ones.
- **The maintainer's commands are left out.** `conformance` needs the cases and a scratch org; the CLI registers those commands when their module is there.

A file that is read at run time and is not under a package's `src/` is listed in the build script. `packages/cli/test/installed.test.ts` runs the packed package outside the repo, and the CLI tests run against the install that `NAPEX_CLI` names. A clone runs from the source, as before.

## A public repo without the old history

The public repo starts from one commit. The current repo stays private as the archive, so nothing in its history, issues or pull requests becomes public (docs/adr/0003).

## A Gap fails a run unless allowed

A test that met a Gap did not pass, so by default the run fails: a green run means every test passed. A project that would rather not be blocked by Napex allows Gaps with `--allow-gaps`, on the command line or, as the project's standing choice, in its `.napexrc`. It changes the exit code and how the JUnit file shows a Gap (skipped, not an error), never the counts. Failed tests, compile errors, crashes and a missed `--min-coverage` still fail the run.

## The JUnit file

`napex test --junit <file>` writes one `testsuite` per test class and one `testcase` per method, times in seconds. A failed assertion or uncaught exception is a `failure`, a Gap is an `error`, and a class that does not compile or crashes the runner is one `error` for the class. It is what one run asks for, so a `.napexrc` cannot hold it, and it does not go with `--census`, which is a report and not a verdict (docs/adr/0039).

## Considered options

- **Publishing each workspace package.** Rejected: every export would be a promise.
- **A bundler that joins the source into a few files.** Rejected: every lookup of a file next to the source would need a second layout, and it is one more tool. Node's compile cache holds start-up down, as in a clone.
- **Running the CLI in a worker thread to get the call stack.** Rejected: `process.cwd`, signals and output order behave differently there than in a clone.
- **A shebang with `env -S node --stack-size=4000`.** Rejected: not every `env` takes `-S`, and an old Node would not reach the message about versions.
- **Publishing the old history.** Rejected: it holds what was never meant to be public.
- **Gaps passing by default.** Rejected: a green run would say nothing about the tests that stopped.
