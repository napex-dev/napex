# Distribution

## One package, `@napex/cli`

It is the only package published. The workspace packages are bundled into it and stay private, because publishing them would make their exports a contract. npm refused the name `napex` as too close to other names, and a scope is exempt from that check. The command is still `napex`. Outside a project that has it installed, `npx napex` looks for another package, so the docs write `npx @napex/cli`.

## Built by erasing types

Node does not strip types inside `node_modules`, so `scripts/build-package.mjs` ships JavaScript. It keeps the layout of the repository, one file per source file, so code that finds a file next to itself works in a clone and in the package. A bundler was rejected for that reason.

- An import the package neither holds nor depends on stops the build.
- Third-party code is a dependency and not a copy, so it brings its own licence.
- The launcher starts the CLI in a process of its own, because Node sets the size of the call stack only at start.
- What only the preview uses is an optional dependency, so a CI job can leave it out.
- The maintainer's `conformance` commands are left out.

A file read at run time that is not under a package's `src/` is listed in the build script.

## A Gap fails a run unless allowed

A test that met a Gap did not pass, so a green run means every test passed. `--allow-gaps` changes the exit code and how the JUnit file shows a Gap, never the counts. Failed tests, compile errors, crashes and a missed `--min-coverage` always fail the run.

## The name

Napex (NAY-pex, "no-org Apex") was developed as Sandbar. The old name is read nowhere. It stays in what an org recorded, such as `Sb_` objects and `sandbar-` scratch org aliases, because a recording says what an org returned for that exact source.
