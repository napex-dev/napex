# The nearest sharing declaration on the call stack decides record access

## Context

Sharing depends on the classes on the call stack and, for triggers, the API version.

## Decision

Each frame records its owning class. Classes without a keyword and `inherited sharing` take the caller's, the entry point is with sharing, and a trigger below API 67 reads without sharing in its own statements. DML runs as the user unless written `as system`.

## Consequences

Call frames must carry the owner even where nothing else needs it.

## In the code

- `packages/apex/interpreter/src/run/run.ts`, `CallFrame.owner`: The class whose code runs in the frame: its sharing keyword decides what record access the code has (docs/explanation/design/access.md).
- `packages/apex/interpreter/src/host/context.ts`, `CallContext.classSharing`: The nearest class on the call stack that declares its sharing decides; `inherited sharing`, no keyword and the script take the caller's, and the entry point is with sharing (cases tests/Tst_Sharing).
- `packages/apex/interpreter/src/host/context.ts`, `CallContext.classSharing`: A trigger below API 67 reads without sharing in its own statements; a class it calls goes by itself (case tests/Tst_NpspApiVersionTrigger).
- `packages/apex/interpreter/src/database/dml-statements.ts`, `dml.args`: `as system` runs without the running user's permissions; `as user` is what a statement is (cases tests/Tst_DmlAccess, Tst_FieldAccess).
- `packages/org/src/access/sharing/files.ts`, `Files.seesLink`: The org returns a ContentDocumentLink by what it links to, not by the file: a user who cannot see a file still reads the link to its owner (case tests/Tst_FileAccess).
- `packages/org/src/access/permissions/save-refusals.ts`, `fileUpdateRefusal`: A refused update of a ContentVersion in system mode names no cross-reference, though the same user's update of the ContentDocument does (case tests/Tst_FileAccess).
