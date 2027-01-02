# A .napexrc holds a project setup, not what a single run asks for

## Context

Command flags that are not project flags come from the command line or from a .napexrc.

## Decision

Only flags that describe a setup or a standing choice are marked rc; coverage and JUnit flags are not. A flag a command does not take is a usage error on the command line and ignored in a .napexrc. Optional values are given only after an equals sign, and the preview user flags are separate from the project user flags.

## Consequences

A new flag has to be classified as a standing choice or a per-run request. The word after --covering or --fetch-missing is never taken as its value.

## In the code

- `packages/cli/src/commands.ts`, `Command.flags`: The flags it takes besides the project flags (see OWN_FLAGS in flags.ts): another flag is a usage error on the command line and ignored in a .napexrc.
- `packages/cli/src/commands/preview/preview.ts`, `userOf`: The user of the component's page, as its URL says it; the project flags choose the server's own.
- `packages/cli/src/flags.ts`, `OwnFlag.rc`: A .napexrc may hold it: a run's setup or a project's standing choice, as opposed to what one run asks for.
- `packages/cli/src/flags.ts`, `OwnFlag.optional`: May stand alone, and takes a value only after `=`: what follows `=` is that value, not on or off.
- `packages/cli/src/flags.ts`, `OWN_FLAGS.--state`: `preview`: the preview state, who its page runs as and what answers its callouts. `--as...` and not `--user-name` or `--assign-perms`, which are the project's own user and go for the whole server.
- `packages/cli/src/flags.ts`, `OWN_FLAGS.--covering`: A switch: the words of the command line are then the classes and triggers to cover.
- `packages/cli/src/flags.ts`, `OWN_FLAGS.--coverage`: Coverage of a test run (docs/explanation/design/coverage.md): asked for by one run, so no .napexrc holds them.
- `packages/cli/src/flags.ts`, `OWN_FLAGS.--junit`: The JUnit file of a test run: asked for by one run, like --lcov.
- `packages/cli/src/flags.ts`, `OWN_FLAGS.--allow-gaps`: Whether a Gap fails a test run (docs/explanation/design/distribution.md): a project's standing choice.
- `packages/cli/src/flags.ts`, `OWN_FLAGS.--heap`: What a run does about the approximated heap: a project's standing choice.
- `packages/cli/src/flags.ts`, `OWN_FLAGS.--timeout`: How long a test may take depends on the project and its machines: a standing choice.
- `packages/cli/src/flags.ts`, `OWN_FLAGS.--fetch-missing`: A switch; the folder to fetch into is `--fetch-missing=<folder>`, never the next word.
