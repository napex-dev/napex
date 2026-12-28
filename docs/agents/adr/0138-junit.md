# A JUnit file always describes the latest run

## Context

CI systems read the file named by --junit, and an older file would be read as the result of a run that failed to start.

## Decision

The file is written for runs that cannot finish or are refused, except that a wrong command line may leave it alone. Allowed Gaps are reported as skipped, a class that did not compile or crashed is one error, and install paths are removed.

## Consequences

Every early exit of napex test has to go through the JUnit writer. Text put into the file has to be escaped for XML 1.0, attributes included.

## In the code

- `packages/cli/src/commands/test-run/test.ts`, `testCommand`: A command line that is wrong may leave the file alone.
- `packages/cli/src/commands/test-run/test.ts`, `testCommand`: The file is written for a run that could not finish too: a CI would else show nothing, or an older run.
- `packages/cli/src/commands/test-run/junit.ts`, `methodProblem`: A Gap the run allows is a test that was skipped, not an error.
- `packages/cli/src/commands/test-run/junit.ts`, `casesOf`: A class that did not compile, or crashed the runner, is one error: none of its methods has a result.
- `packages/cli/src/commands/test-run/junit.ts`, `suitesOf`: One suite for each class: a class asked for twice (`A.one A.two`) is still one.
- `packages/cli/src/commands/test-run/junit.ts`, `NOT_XML`: What XML 1.0 cannot hold, not even as a character reference: most control characters, lone surrogates, U+FFFE and U+FFFF.
- `packages/cli/src/commands/test-run/junit.ts`, `attribute`: A reader turns a line break or tab of an attribute into a space, so each is written as a reference.
- `packages/cli/src/commands/test-run/junit.ts`, `Junit.stopped`: For a run that stops: the file says why, so a CI system reads no older run. Does nothing once results are written.
- `packages/cli/src/commands/test-run/junit.ts`, `junitOfRefused`: The note goes to stderr: whether --json was asked for is part of what was not read.
- `packages/cli/src/shownpath.ts`, `withoutInstallPaths`: `text` with the files of the install named from its root, and a dependency's from its node_modules: a report file leaves the machine.
