# Contributing to Napex

Thanks for helping. Most contributions are small: one missing method or one behaviour, proven against a real org.

## Setup

Users install Napex from npm ([getting started](docs/getting-started.md)). To contribute, clone it:

```sh
git clone https://github.com/napex-dev/napex.git
cd napex
npm install
npm run typecheck && npm test
```

To use your clone as the `napex` command, link its launcher onto your PATH: `ln -s "$PWD/bin/napex" /usr/local/bin/napex`. It is a shell script, so on Windows build the package and install that instead:

```powershell
npm run build:package
npm install -g (Resolve-Path dist\napex-cli-*.tgz)
```

A number such as `#123` in the code, a conformance case or a [decision record](docs/adr/) from before this repository was public refers to the private repository where Napex was first developed, not to an issue here.

You need Node.js 24 or newer. To record conformance cases you also need the Salesforce CLI and a scratch org (see [conformance](docs/conformance.md#recording)).

## The loop

Napex's output is the backlog. When code hits something that isn't built yet, it stops with:

```
not implemented: Approval.isLocked(String)
```

To build it:

1. **Record the truth.** Write a conformance case in `packages/conformance/cases/<area>/` that uses the feature, edge cases included. Record it in a scratch org with `napex conformance record`.
2. **See it fail.** `napex conformance check <filter>`.
3. **Build it** in the module that owns the concern (see below).
4. **Prove it.** All three must pass:

   ```sh
   npm run typecheck
   npm test
   npm run check:conformance
   ```

Once it lands on `main`, run `npm run coverage` and commit the updated numbers with the change. [Coverage](docs/coverage.md) explains what they measure.

The org is the oracle. Don't change a recording to match Napex. Match the recording, error messages included.

## Where code goes

Several people and agents edit this repository at the same time, so each change lands in the smallest file that owns its concern.

- **Core classes** are `Interpreter` (`packages/runtime/src/interpreter.ts`), `Checker` (`packages/types/src/checker.ts`) and `Mapper` (`packages/parser/src/map.ts`). A core class only gains a field, an entry point, or a dispatch `case` that calls into a module.
- **Everything else** is a free function in the sibling folder (`interpreter/`, `checker/`, `map/`) that takes the instance first: `binaryOp(rt, e, frame)`. The first parameter is `rt`, `ck` or `mp`. Mapper functions are named `mapX`.
- **Find the right module** by its first line, which states its concern: `head -1 packages/runtime/src/interpreter/*.ts`.
- **Standard library methods** go in the `packages/stdlib/src/` plugin for that area (`string.ts`, `dates.ts`, `json.ts`...).
- **Split a module** once it passes about 400 lines or mixes two concerns. Give the new module its own first-line concern.
- **Lists that every feature appends to** (plugin lists, registries, exports) get one entry per line.
- **Name functions** so they differ from the locals at their call sites: `placeOf`, `buildQuery`, `targetOf`.

## The preview's interface

The pages around a previewed component are a React app with [shadcn](https://ui.shadcn.com) components in `packages/preview/ui` ([ADR 0059](docs/adr/0059-the-previews-interface-is-shadcn-and-built.md)). The frame the component runs in is plain JavaScript in `packages/preview/src/client`.

- `napex preview` builds the interface when it is missing or older than its source. After a change, start the preview again.
- `npm run test:browser` drives it in Chromium (`npx playwright install chromium` once). CI runs it on `main`, after the merge.
- Take a control from shadcn before writing one, and a colour from the tokens in `packages/preview/ui/ui.css`.

## The package

`npm run build:package` packs `napex`, the one npm package ([ADR 0057](docs/adr/0057-one-bundled-package-a-public-repo-without-history-and-gaps-fail-a-run.md)), and prints the tarball's path. A new file that is read at run time and is not under a package's `src/` is listed in `scripts/build-package.mjs`.

`npm test` builds it and runs it outside the repo. To run the CLI tests against an install of your own, name its folder: `NAPEX_CLI=<folder>/node_modules/@napex/cli npx vitest run packages/cli/test`.

## Releases

A release is one pushed version tag, which starts [release.yml](.github/workflows/release.yml).

1. In a pull request, set the new version with `npm version <version> --no-git-tag-version`. While the version is `0.x`, a breaking change raises the middle number (`0.1.3` to `0.2.0`), and anything else raises the last one.
2. Merge it.
3. Tag the merged commit on `main` and push the tag: `git tag v<version> && git push origin v<version>`.

The workflow runs all checks, on Linux and on Windows, packs the package, installs it in an empty folder and tests that install. Only then does it publish that same tarball, through npm's [trusted publishing](https://docs.npmjs.com/trusted-publishers): no npm token is stored anywhere. A tag that does not match the version stops it, and it publishes from `napex-dev/napex` only.

For a dry run, which does everything but publish, run the Release workflow by hand (Actions → Release → Run workflow, or `gh workflow run release.yml`).

### Setting up trusted publishing

This is done once. npm takes a trusted publisher only for a package that exists, so the first version is published by hand:

1. Run a dry run on the commit to be released, download its tarball (`gh run download <run-id> --name package`), and publish that file: `npm login`, then `npm publish ./napex-cli-<version>.tgz --access public`.
2. In the package's settings on npmjs.com, add a trusted publisher for GitHub Actions: organization `napex-dev`, repository `napex`, workflow filename `release.yml`, no environment. Under allowed actions, select `npm publish`: a new publisher is otherwise allowed only to stage a release. npm drops a publisher that has not published within 2 days of being added; add it again then.
3. Once a tag has published, set the package's publishing access to "Require two-factor authentication and disallow tokens".

The tag of the hand-published version can be pushed afterwards: the workflow leaves a version alone that npm already has from the same tarball.

## Decisions

A change that sets a direction, such as a new value representation or a new way to model org behaviour, gets a [decision record](docs/adr/). Use the words in the [glossary](GLOSSARY.md).

## Org data

Never commit code, class names or data from a real customer org ([ADR 0003](docs/adr/0003-private-org-code-stays-out-of-the-repo.md)). Anything org-specific belongs in the gitignored `private/` folder. Conformance cases use made-up objects in the conformance scratch org.

## Pull requests

- Keep one concern per pull request.
- Say which conformance cases the change adds or fixes.
- `npm run typecheck`, `npm test`, `npm run check:structure` and `npm run check:conformance` must be green. The commit hook runs the typecheck and the structure check. CI runs all four on Linux with Node 24 for a pull request, unless it changes only documentation (the list is in [ci.yml](.github/workflows/ci.yml)), and adds Node 26, Windows and the browser tests on `main`. A pull request merges once its `CI passed` check is green.
