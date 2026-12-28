# SOQL and SOSL reach their engines parsed, with what depends on the call already fixed

## Context

Inline and dynamic queries share one engine.

## Decision

The query shape keeps whether a value is a literal or a bind, snapshots the clock once for the whole query, and inline SOSL binds are read where the search is written.

## Consequences

Engines can apply the org's different rules for literals and binds without the source.

## In the code

- `packages/apex/model/src/query.ts`, `Query.joins`: The parent paths FROM joins after the object; each must be one the object has (case soql/240).
- `packages/apex/model/src/query.ts`, `QueryOperand`: Snapshot the clock for the whole query. The engine resolves midnight in the running user's zone.
- `packages/apex/model/src/query.ts`, `QueryCondition`: `IN` and `NOT IN` compare with a list; every other operator with one value.
- `packages/apex/model/src/query.ts`, `QueryCondition`: The value is written in the query, not a bind.
- `packages/apex/model/src/query.ts`, `QueryCondition`: The value is a date or datetime literal; the field must be of its type.
- `packages/apex/model/src/query.ts`, `conjunction`: The comparisons of a WHERE that is one comparison or an AND of them; anything else as itself, for the caller to refuse.
- `packages/apex/model/src/sosl.ts`, `SoslSearch.binds`: Inline SOSL: the values of the bind variables in the RETURNING clauses (lower-cased names), read where the search is written. Absent for a string.
