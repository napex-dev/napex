# Checker results are kept beside the shared AST and cached per session

## Context

Parsed classes are shared between runs, so nothing may be written on the AST.

## Decision

Static types and overload choices live in side tables, and a re-check forgets an earlier choice. A class is checked again only when a class name it resolved now resolves to other code. Checker logic lives in modules, so its fields are not private.

## Consequences

The cache relies on each file being parsed once per process and on one run at a time.

## In the code

- `packages/apex/type-checker/src/checker.ts`, `Scope.topLevel`: The top level of an anonymous script, where locals behave as fields ("Duplicate field", "Illegal forward reference").
- `packages/apex/type-checker/src/checker.ts`, `Checker`: The checker's state, public API and the expression dispatch. The rest lives in ./checker/*.ts as functions that take the checker first, so its fields are not private.
- `packages/apex/type-checker/src/checker.ts`, `Checker.invalid`: Written types already reported as invalid: a type is resolved each time its variable is used.
- `packages/apex/type-checker/src/checker.ts`, `Checker.asUser`: Checking anonymous Apex: it compiles as the user running it, who sees the fields the schema's describe showed, not the hidden ones (case sobjects/041).
- `packages/apex/type-checker/src/checker.ts`, `Checker.flows`: The API names, lowercase, of the project's active flows; undefined when the run was given none (then `Flow.Interview.<Name>` is not judged).
- `packages/apex/type-checker/src/checker.ts`, `Checker.checkTrigger`: Checks a trigger's body. It is org code: it sees every field, as classes do.
- `packages/apex/type-checker/src/walk/cache.ts`, `CheckCache`: The checks of loaded classes, kept between the runs of one session (one project, one schema, one set of native classes). It relies on a file being parsed once per process, so a class is the same declaration in every run, and on one run at a time: the static types and overload choices of all runs live in `types` and `choices`, where a class checked again overwrites its own.
- `packages/apex/type-checker/src/walk/calls.ts`, `call`: What an earlier check chose says nothing about this one.
- `packages/apex/type-checker/src/types/typing.ts`, `genericInterfaceMismatch`: batchable/002-006. A generic system interface such as Database.Batchable\<T> is invariant: a class that implements it with other type arguments than the target's cannot be assigned to it.
