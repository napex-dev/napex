# Vendored: sf-formula-parser

Salesforce formula lexer, parser and evaluator, copied from
[jetstreamapp/sf-formula-parser](https://github.com/jetstreamapp/sf-formula-parser)
v3.0.0 (commit `92d9916`), MIT licensed (see `LICENSE`). See docs/explanation/design/data.md.

Napex owns this copy and changes it in place. Changes from upstream:

- Removed the formatter (`src/format/`, `formatFormula`, `formatAST`) and its tests.
- Type-only imports, for this repo's `verbatimModuleSyntax`.
- `+`, `-`, `*` and `MOD` compute exactly on decimals of up to 15 digits (`src/evaluator/decimal.ts`),
  so `0.1 + 0.2 = 0.3` as in the org.
- `treatBlanksAsZeroes` works: a blank field the schema types as number, currency or percent reads as 0.
  Upstream accepted the option and ignored it.
- Date, datetime or time arithmetic with a blank operand gives blank instead of an error.
- `REVERSE`.
- `markDateTime` is exported, so a caller can pass a Datetime field value.
- The `localDate` option: `TODAY()` and `DATEVALUE(datetime)` give the date in the user's time zone.
  `TIMEVALUE` takes a Datetime and gives its GMT time of day.

- `schema` may be a built `SchemaMap` (exported), which the evaluator reuses instead of building one per evaluation.

Tests for these changes: `src/__tests__/napex-fixes.test.ts`.
