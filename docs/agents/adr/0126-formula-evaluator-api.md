# Formula functions reach the evaluator only through the function context

## Context

Functions such as ISCHANGED need the prior record and the lexer and walkers have contracts their types do not show.

## Decision

resolvePrior resolves a path against the prior record with the same schema typing. walkAST visits in pre-order and only treats ancestors as active.

## Consequences

A function that reads the prior record directly would skip schema typing. A subtree shared by two parents is visited once per occurrence.

## In the code

- `packages/formula/src/functions/registry.ts`, `FunctionContext.resolvePrior`: Resolve a field path against `priorRecord` the way the current record is resolved, including schema validation and typing. Null without a prior record.
- `packages/formula/src/lexer/lexer.ts`, `Lexer.pushToken`: Push a token that ends at the current position (call after consuming the token's characters).
- `packages/formula/src/parser/walk.ts`, `walkAST`: Walk in pre-order. Only ancestors are active, so shared subtrees are visited once per occurrence.
