# Query mapping reproduces the org where the grammar disagrees with it

## Context

apex-parser's grammar accepts or rejects some SOQL and SOSL differently from a real org.

## Decision

The mapper rewrites or reports those forms: AS in FROM is blanked in place, reserved words are not aliases, aliases are resolved out of field paths, and org errors are raised with the org's text. Forms with no recording are gaps (Gap `SOQL with <form>`).

## Consequences

Rewrites must keep source positions. A change here needs the cited conformance case.

## In the code

- `packages/apex/parser/src/map.ts`, `CollectingListener.syntaxError`: SOQL takes no `AS` before an alias: the grammar reads `AS` as the alias and trips on the name after it, where the org refuses the `AS` itself (case soql/132). The org's text has no position.
- `packages/apex/parser/src/map.ts`, `shortened`: The parser's own message lists every token it would have taken, often over a hundred. Apex source says only the token it stopped on. A SOQL or SOSL string keeps the parser's words, since what `Database.query` throws is read from them.
- `packages/apex/parser/src/map.ts`, `CollectingListener.apexSyntaxError`: One report per opening, however many errors the grammar finds after it.
- `packages/apex/parser/src/map.ts`, `parseSoql`: Parses SOQL given as a string, as Database.query gets it. Text after the query is a syntax error.
- `packages/apex/parser/src/map/from-as.ts`, `AS_IN_FROM`: Text literals and comments are matched first and kept as written.
- `packages/apex/parser/src/map/from-as.ts`, `blankFromAs`: The source with each such AS replaced by as many spaces, so every position stays.
- `packages/apex/parser/src/map/soql-dates.ts`, `mapSoqlDateLiteral`: Undefined for a literal not built: the fiscal ones depend on the org's fiscal year, and the documentation of `LAST_N_YEARS:n` contradicts itself.
- `packages/apex/parser/src/map/soql-from.ts`, `RESERVED`: Words SOQL reserves: the grammar takes one of them for an alias where the org reads a clause.
- `packages/apex/parser/src/map/soql-from.ts`, `eachPath`: Every field path of the query's own clauses, replaced by what `change` returns. Subqueries keep theirs.
- `packages/apex/parser/src/map/soql-from.ts`, `resolveAliases`: Writes the query's paths without its aliases, so that everything after the mapper sees field paths only. A child subquery sees the alias of the query around it: in its FROM it is that object, in a field path it is out of scope. A name that is no alias stays, and is refused as a relationship the object does not have.
- `packages/apex/parser/src/map/soql.ts`, `mapQuery.alias`: An alias names a column of an aggregate query (cases soql/051, 052); a subquery's columns have none.
- `packages/apex/parser/src/map/soql.ts`, `mapQuery`: FOR UPDATE locks rows, which nothing here contends for (case soql/047); FOR VIEW and FOR REFERENCE are a gap.
- `packages/apex/parser/src/map/soql.ts`, `mapQuery.whereGap`: An aggregate in WHERE is the org's error to raise, not a gap (case soql/057).
- `packages/apex/parser/src/map/soql.ts`, `mapSoqlWhere`: A leading NOT binds to the first condition only: `NOT a AND b` is `(NOT a) AND b`.
- `packages/apex/parser/src/map/sosl.ts`, `PLAIN_FIELD`: A field name or path, or `toLabel(path)`, which the SOQL the search runs reads as a query does (case tests/Tst_SoslToLabel).
- `packages/apex/parser/src/map/sosl.ts`, `specsOf`: The field specs of a RETURNING list, in order (the grammar nests the rest of the list to the right).
- `packages/apex/parser/src/map/sosl.ts`, `mapWith`: One WITH clause; the ones the org's search does not distinguish keep their text (`other`).
- `packages/apex/parser/src/map/sosl.ts`, `mapSosl.filter`: USING ListView does not change what the org returns (case tests/Tst_SoslReturningClauses).
