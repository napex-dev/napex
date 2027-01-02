# Inline SOQL and SOSL are carried as structured queries that record what the org would refuse

## Context

The org refuses some query forms with its own message, and other forms are not built yet.

## Decision

The query AST keeps the source text and positions for compile errors, flags forms the org refuses separately from forms napex does not run, and keeps SOSL filters as SOQL text with binds as written.

## Consequences

A form the org refuses must raise the org's error, and a form that is only missing must raise a gap.

## In the code

- `packages/apex/parser/src/ast.ts`, `SoslExpr`: Inline SOSL: `[FIND :term RETURNING Account(Id, Name)]`. `find` is the bound term, null for a literal one (a test cannot tell).
- `packages/apex/parser/src/ast.ts`, `SoslExpr.scope`: The search scope (`IN NAME FIELDS`); null when the query does not write one.
- `packages/apex/parser/src/ast.ts`, `SoslExpr.clauses`: The WITH clauses, then LIMIT; the search decides what each does.
- `packages/apex/parser/src/ast.ts`, `SoslClause`: WITH USER_MODE or WITH SYSTEM_MODE: what the running user's permissions drop from the results (docs/explanation/design/access.md).
- `packages/apex/parser/src/ast.ts`, `SoslReturning.where`: The filter, sort and paging written inside the parentheses, as SOQL text (bind variables stay `:name`).
- `packages/apex/parser/src/ast.ts`, `SoqlExpr.text`: The query as written between the brackets: compile errors point into it.
- `packages/apex/parser/src/ast.ts`, `SoqlQuery.fromCol`: Where `from` starts in `text` (1-based), for "No such column" errors.
- `packages/apex/parser/src/ast.ts`, `SoqlQuery.having`: HAVING: comparisons name an aggregate (`fn`) or a grouped field.
- `packages/apex/parser/src/ast.ts`, `SoqlQuery.aggregateInWhere`: An aggregate function in WHERE: the org refuses the query (case soql/057).
- `packages/apex/parser/src/ast.ts`, `SoqlQuery.invalidAggregate`: ORDER BY toLabel(..): the org refuses it, "Invalid aggregate function: toLabel" (case soql/101).
- `packages/apex/parser/src/ast.ts`, `SoqlQuery.securityEnforced`: WITH SECURITY_ENFORCED: Database.query refuses it (case soql/047).
- `packages/apex/parser/src/ast.ts`, `SoqlQuery.allRows`: ALL ROWS: deleted records are read too (case dml/093).
- `packages/apex/parser/src/ast.ts`, `SoqlQuery.unsupported`: A clause or form napex does not run yet: running the query is a gap.
- `packages/apex/parser/src/ast.ts`, `SoqlQuery.aliases`: The aliases FROM gives, lower case; the field paths are written without them (map/soql-from).
- `packages/apex/parser/src/ast.ts`, `SoqlQuery.joins`: `FROM Contact c, c.Account a`: each later entry as written, and the parent path it names from the object.
- `packages/apex/parser/src/ast.ts`, `SoqlQuery.refused`: A form the org refuses, with its message (cases soql/237, 239, 240).
- `packages/apex/parser/src/ast.ts`, `SoqlCondition`: `toLabel(Type) = ..`: compared as the label.
- `packages/apex/parser/src/ast.ts`, `SoqlValue`: A relative date literal (`TODAY`, `LAST_MONTH`): the units `from` to `to` counted from the running user's current one (case soql/150).
- `packages/apex/parser/src/ast.ts`, `SoqlOrder.nullsLast`: NULLS FIRST is the default either way (case soql/018).
- `packages/apex/parser/src/map/mapper.ts`, `AGGREGATE_IN_WHERE`: The feature name WHERE's mapping reports for an aggregate function, which `query` turns into aggregateInWhere.
- `packages/apex/parser/src/map/soql.ts`, `dateFunctionPath`: `CALENDAR_YEAR(CloseDate)` or `DAY_ONLY(convertTimezone(CreatedDate))` as one path segment of that text, which the checker and the engine read as the function of the field (apex-model date-functions); undefined for any other function.
- `packages/apex/parser/src/map/misplaced-calls.ts`, `misplacedCall`: a function inside another, or `convertTimezone` alone, is a syntax error to the grammar; the error carries the org's message and whether SELECT or a later clause holds the call, since `Database.query` raises a catchable exception only for SELECT (case tests/Tst_DateFunctionForms).
