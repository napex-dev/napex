# SOSL returns what a test fixed, and outside a test only the recorded shape

## Context

The org search index does not see records of the running transaction, and tests fix the result Ids.

## Decision

Each RETURNING clause runs as SOQL over the candidate Ids with its share of the overall LIMIT, and access, API version and an AccessLevel apply as for a query.

## Consequences

Unrecorded clauses and shapes are gaps rather than an in-memory full text search (Gap `SOSL string the parser rejects: <text>`).

## In the code

- `packages/org/src/querying/sosl/find.ts`, `checkClauses`: The WITH and LIMIT clauses (case soql/102). The org runs SPELL_CORRECTION, SNIPPET, METADATA and LIMIT without changing what this search returns; DIVISION, DATA CATEGORY and PricebookId are refused as the org refuses them. Other clauses (NETWORK, HIGHLIGHT, ...) are gaps. WITH SECURITY_ENFORCED, which the grammar lacks, is refused in `searchText`.
- `packages/org/src/querying/sosl/find.ts`, `isRecordedEmptyShape`: Outside a test the org's index has not seen a record inserted in the same run: nothing is found. Recorded for exactly one Account in RETURNING, searched with `IN ALL FIELDS` (case soql/102); every other shape is a gap.
- `packages/org/src/querying/sosl/find.ts`, `soqlOf.inIds`: The Ids are written into the text, so the bind variables of the clause resolve from the caller's locals.
- `packages/org/src/querying/sosl/find.ts`, `limitsOf`: The overall LIMIT after the last RETURNING clause is shared out by clause, in order: each clause gets the rest divided by the clauses left, rounded up, and never more than its own LIMIT; what a clause is allotted is spent, found or not (case tests/Tst_SoslOverallLimitShapes).
- `packages/org/src/querying/sosl/find.ts`, `overallLimit`: A negative bound overall LIMIT of `Search.query` limits nothing, and a null one is a counted NullPointerException (case tests/Tst_SearchQueryAccessLevel). Inline SOSL with either is a Gap.
- `packages/org/src/querying/sosl/find.ts`, `find`: The term rules are `checkTerm`'s.
- `packages/org/src/querying/sosl/find.ts`, `checkTerm`: Outside a test a term needs two characters besides `*`, `(`, `)` and spaces (cases soql/244, 487): `()` and `a*` are too short, `{}` is not. A search refused for its term, a null or an Integer bind included, is counted against the SOSL limit; a null or blank search text (`checkSearchText`) and a level conflict are not.
- `packages/org/src/querying/sosl/find.ts`, `checkSearchable`: A custom object without Allow Search refuses `Search.query`; inline SOSL of one is not recorded (Gap `SOSL of <object>, which does not allow search`).
- `packages/org/src/querying/sosl/find.ts`, `find.NO_RECORD`: Under AccessLevel.USER_MODE the org refuses a hidden field even when nothing is found, so the clause still runs, over an Id no record has. With no level and nothing found it refuses no field (case tests/Tst_SearchQueryAccessLevel).
- `packages/org/src/querying/sosl/find.ts`, `find.level`: An AccessLevel on `Search.query` refuses a WITH USER_MODE or SYSTEM_MODE in the text, after the objects and fields are checked in the level's mode. An object it may not read is named in lower case, as `sObject type 'contact' is not supported`, a custom object too (case tests/Tst_SearchQueryAccessLevel).
- `packages/apex/interpreter/src/database/sosl.ts`, `boundTerm`, `boundLimits`: A string's term and LIMIT binds are read where `Search.query` is written. An unbound term stops the org's transaction past any catch, so it is a gap.
- `packages/apex/classes/src/database/search.ts`, `register.statics.setFixedSearchResults`: The next searches in the test return these records, whatever they look for; a later call replaces them.
