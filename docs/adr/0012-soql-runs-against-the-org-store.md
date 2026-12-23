# Inline SOQL runs against the org store, in a query engine plugin

Inline SOQL (`[SELECT … FROM …]`) reads the run's org store (docs/adr/0011). The parser maps the query to a `Soql` expression that keeps its text and clauses. The runtime evaluates bind variables (`:name`, `:a.Id`, `IN :ids`) and hands a `Query` to the **query engine**, a function one plugin registers with `Registry.defineQueryEngine`. The stdlib's `soql` plugin is that engine: it filters, sorts and pages the stored records and builds the rows as SObject values.

What the org does, from cases `soql/001`–`036`:

- **Field order.** A row prints the selected fields in SELECT order, then `Id` if it was not selected: `SELECT Name` gives `Account:{Name=Acme, Id=…}`. A path through a parent (`Account.Name`, in SELECT or WHERE) adds the lookup field (`AccountId`) where the path is. A parent record prints `Id` first. Child subquery rows print the lookup field and `Id` first, then the selected fields.
- **Nulls.** A selected field that is null is not printed, but reading it gives null. A parent that is null leaves the relationship null.
- **Unqueried fields.** Reading a field the query did not select throws `SObjectException: SObject row was retrieved via SOQL without querying the requested field: Account.NumberOfEmployees`, through a parent too. A field set after the query can be read, and prints after `Id`.
- **One row.** Assigning a query to an SObject variable takes its only row; none or more throw `QueryException: List has no rows for assignment to SObject` / `List has more than 1 row …`. `SELECT COUNT() …` is an Integer.
- **Matching.** Text `=`, `!=`, `IN`, `LIKE` and ORDER BY ignore case. ORDER BY puts nulls first for ASC and DESC unless NULLS LAST. Deleted and rolled-back records are not found. Rows are copies: changing one changes nothing stored.
- **Checkboxes.** Insert stores every checkbox that was not set as `false` (its default), so `IsDeleted` and friends are queried as `false`.
- **Compile errors.** An unknown field gives the org's multi-line message with a caret and column (case `soql/029`); an unknown object gives `Invalid type: Schema.Foo__c`.

The runtime marks the List a query returns. Assigning it to a variable, field or parameter of an SObject type takes the one row; any other List is assigned as is. A query result SObject carries the set of fields and relationships it selected (`SObjectState.queried`), which `readField` checks.

## Considered options

- **The engine in the runtime.** Matching, ordering and row shape are platform behaviour; the stdlib holds the org store and is written against the plugin API only, as for DML. The runtime keeps only what needs the interpreter: binds and single-row assignment.
- **A string query for the engine.** `Database.query` will need a SOQL parser of its own; inline SOQL already has the parse tree. The `Query` shape is what both will hand the engine.
- **Typing the query in the checker.** The checker gives the expression an unknown type; Apex accepts a query where a List or one SObject is expected, and the runtime converts on assignment. Static types for queries can come with a case that needs them.

## Consequences

- Not supported yet, and reported as gaps: aggregate functions and GROUP BY, aliases, `TYPEOF`, `FOR UPDATE`, `WITH`, `USING SCOPE`, `ALL ROWS`, date literals and functions, comparing dates and times, the same child relationship twice in one SELECT, semi-joins (`IN (SELECT …)`), `INCLUDES`/`EXCLUDES`, `Database.query`, and assigning a child relationship.
- A compile error is reported only for an unknown plain field on a one-line query; other wrong names fail at run time as gaps.
- A checkbox set to null on insert is stored as `false`; no case records this yet.
- Formula fields are computed (docs/adr/0021) and roll-up summary fields too (docs/adr/0022); neither is stored.
- Rows come back in insert order without ORDER BY. The org promises no order; code that depends on it may differ.
