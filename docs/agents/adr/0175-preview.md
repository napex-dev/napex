# napex preview prints the URL first and then keeps serving

## Context

The preview server reacts to saves and page calls after the command has printed its URL, and tools read the first lines it prints.

## Decision

The seed is read before the server starts, log entries are held until the URL is out, and uncaught errors are printed without ending the server.

## Consequences

Output added before the URL breaks readers that expect it first. A new startup check that can fail should run before the server is up.

## In the code

- `packages/cli/src/commands/preview/preview.ts`, `previewCommand`: Read here too, so that a bad seed file ends the command and is not first met by a call.
- `packages/cli/src/commands/preview/preview.ts`, `previewCommand.held`: Nothing is printed of what the preview does until the URL is out.
- `packages/cli/src/commands/preview/preview.ts`, `previewCommand.survive`: The server outlives whatever a save or a page sets off.
- `packages/cli/src/commands/preview/preview.ts`, `previewCommand`: What the check logged is in the problems just printed.
