# Napex ships as one package built from the repository layout

## Context

The CLI and its workspace dependencies are published as @napex/cli, without the maintainer packages.

## Decision

The build copies the packages in the layout of the repo and erases types to JavaScript, so relative file lookups work as in a clone. Code tolerates missing maintainer commands and optional preview dependencies, and both .ts and .js worker files.

## Consequences

Moving a file can break a path that only the installed package uses. The manifest must name the public repository, or npm trusted publishing refuses it.

## In the code

- `packages/cli/src/commands.ts`, `maintainerCommands`: The maintainer's commands: the packed package has neither their module nor packages/conformance (docs/explanation/design/distribution.md).
- `packages/cli/src/commands/preview/previewdeps.ts`, `manifest`: The preview's own manifest: in a clone and in the packed package it is at the same place from here.
- `packages/cli/src/commands/preview/previewdeps.ts`, `missingPreviewPackages`: The folders are looked in, as a package with `exports` may not resolve by its name.
- `packages/project/src/testing/pool.ts`, `startPool.spawn.w`: .ts in a clone, .js in the packed package.
- `packages/cli/test/scripts/installed.test.ts`, `files`: Its own files: a global install nests its dependencies inside it.
- `packages/cli/test/scripts/installed.test.ts`: npm's trusted publishing takes a package only from the repository its manifest names.
- `scripts/build-package.mjs`: Builds and packs `@napex/cli`, the one package Napex is published as (docs/explanation/design/distribution.md): `npm run build:package`. The CLI and every workspace package it depends on are copied in the layout of the repo, so code finds the files next to it as it does in a clone. Their TypeScript becomes JavaScript by erasing the types, as Node does when it runs a clone. The tarball's path is the last line printed.
- `scripts/build-package.mjs`, `LEFT_OUT`: The maintainer's packages, which the package does not hold; the CLI leaves their commands out when they are missing.
- `scripts/build-package.mjs`, `MARKER`: Stands in an --out folder this script made, so that a later build may replace it.
- `scripts/build-package.mjs`, `readmeOfPackage`: The README is also the package's page on npm, where a relative link leads nowhere: each points at the version's tag instead.
