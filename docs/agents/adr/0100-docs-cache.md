# The docs index lives in a shared user cache under a versioned format

## Context

napex docs build downloads Salesforce guides and worktrees on different commits share the result.

## Decision

The index folder is named by release and format number, and the format is raised when index.json or the Markdown changes shape. PDFs are downloaded with curl and checked to be PDFs.

## Consequences

A shape change without a new format number breaks other worktrees. Replacing curl with fetch fails, because the site leaves out its intermediate certificate.

## In the code

- `packages/cli/src/commands/docs/build.ts`, `FORMAT`: Raise it when index.json or the Markdown changes shape: worktrees on different commits share the cache, and each reads the index its own code wrote.
- `packages/cli/src/commands/docs/build.ts`, `download`: Downloads with curl: the site leaves its intermediate certificate out, which Node's fetch refuses and the system's own verification completes.
- `packages/cli/src/commands/docs/build.ts`, `download`: A guide that does not exist can answer with a short text and no error status.
