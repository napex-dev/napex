# The CLI is started with its own Node flags, and its launcher takes care of signals and exit status

## Context

Apex allows 1,000 nested calls, and the main thread stack size is fixed when Node starts. The source and the packed package run on Node directly, and the launcher may be run by an old Node.

## Decision

The launcher starts Node again with a larger stack and the preload, replacing its own process where execve exists and running a child on Windows. Workers are given the same depth through resource limits and the same flags. Heavy modules such as the preview are imported only by the command that needs them.

## Consequences

The launcher must stay plain JavaScript that an old Node can parse. On Windows it must not forward Ctrl-C to the child, which receives the console event itself.

## In the code

- `packages/cli/bin/napex.js`: The `napex` command of the packed package (docs/explanation/design/distribution.md): starts the CLI with the flags bin/napex gives it in a clone, on any system. It runs on an old Node too, to say which versions work, so keep it plain.
- `packages/cli/bin/napex.js`, `args`: The main thread's call stack is set when Node starts (Apex allows 1,000 nested calls), so Node is started again.
- `packages/cli/bin/napex.js`: The CLI takes this process's place: a signal reaches it once, and its ending is this command's.
- `packages/cli/bin/napex.js`: Node calls execve experimental.
- `packages/cli/bin/napex.js`, `cli`: Windows cannot, so the CLI is a child. Ctrl-C there is an event of the console, which the child gets itself: passing it on would end it, and `napex preview` before it has closed.
- `packages/cli/src/commands/preview/preview.ts`, `previewCommand`: Loaded here so that no other command pays for the compiler and the web server.
- `packages/cli/src/commands/preview/preview.ts`, `previewCommand.org`: A worker inherits the flags the CLI was started with; a test runner's own are not for a worker.
- `packages/project/src/testing/pool.ts`, `startPool.spawn.w`: A worker inherits the flags the CLI was started with (a test runner has none, and its own are not for a worker).
- `packages/project/src/testing/pool.ts`, `spawn.w.resourceLimits`: Apex allows 1,000 nested calls; the main thread gets that from --stack-size.
- `packages/cli/test/launcher.test.ts`: Windows has no signals: Ctrl-C is an event of the console, which reaches every process in it.
