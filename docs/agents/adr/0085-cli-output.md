# Exit codes and output streams carry a fixed meaning

## Context

Scripts, CI systems and agents read the CLI through its exit code and its output, some of it with --json.

## Decision

A usage problem exits 2 and a failed run exits 1; napex check also uses 3 for missing metadata, and its hints never change the code. With --json, stdout holds only JSON and notes go to stderr. Commands that print a report set process.exitCode instead of calling process.exit.

## Consequences

Calling process.exit after printing would drop what is still buffered for a pipe. A new message in a --json run belongs on stderr or inside the JSON.

## In the code

- `packages/project/src/check/check-project.ts`, `CheckResult.hints`: What may be absent too and cannot be named; no part of the exit code.
- `packages/cli/src/commands/test-run/test.ts`, `endCoverage`: What follows the report: the verdict on the minimum and the LCOV file. False when the run fails for either. With --json stdout holds only the JSON, so both are told on stderr.
- `packages/project/src/check/gapscan.ts`, `MissingMemberGap.reached`: Those that can reach a use at all, by any path of names. In a connected project that is nearly every test class; 0 is code no test waits on.
- `packages/cli/src/invocation.ts`, `CliError`: A run that stops with a message and an exit code (2 for a usage problem, 1 for a failure); the message is printed as `napex: <message>`.
- `packages/cli/src/main.ts`, `argv`: Commands that print a report set process.exitCode instead of calling process.exit(): exiting drops what is still buffered for a pipe (64 KB).
- `packages/cli/src/commands/test-run/reportfile.ts`, `writeReportFile`: False, after saying why, when the file cannot be written. With --json stdout holds only the JSON, so the note is told on stderr.
