# Blank values behave differently in text, numeric and temporal formula contexts

## Context

Salesforce treats a blank as an empty string in text context and as unknown elsewhere.

## Decision

Equality coerces blank to "" when either side is text or both are blank, and otherwise gives blank. NULLVALUE with a text substitute never substitutes. With treatBlanksAsZeroes, only a field the schema types as numeric reads as 0.

## Consequences

Without a schema a blank field stays blank. Date, datetime and time arithmetic with a blank operand gives blank.

## In the code

- `packages/formula/src/__tests__/test-cases.ts`, `EQUALITY_TESTS`: Null equality — STRING context: null coerced to ""
- `packages/formula/src/__tests__/test-cases.ts`, `EQUALITY_TESTS`: Null equality — NUMERIC context: three-valued logic (returns null)
- `packages/formula/src/__tests__/test-cases.ts`, `NULLVALUE_TESTS`: Note: NULLVALUE with string type has special behavior In the real engine, string-typed NULLVALUE is optimized away
- `packages/formula/src/evaluator/evaluator.ts`, `Evaluator.lookupFieldWithSchema`: "Treat blank fields as zeroes" reads a blank number, currency or percent field as 0. Only the schema says a field is numeric, so without one a blank stays null.
- `packages/formula/src/evaluator/operators.ts`, `assertNotString`: Salesforce rejects strings in arithmetic operators (-, *, /, ^). Not + since + does concatenation.
- `packages/formula/src/evaluator/operators.ts`, `add`: A blank operand with a date, datetime or time gives blank
- `packages/formula/src/evaluator/operators.ts`, `subtract`: A blank operand with a date, datetime or time gives blank
- `packages/formula/src/evaluator/operators.ts`, `equality.leftIsString`: String equality mode: if either operand is a string, or both are null
- `packages/formula/src/functions/logical.ts`, `sameValue`: ISCHANGED equality: same value, not same object. Dates compare by timestamp, times by milliseconds, geolocations by coordinates, and schema-marked picklists by their text. Unlike `valuesEqual` there is no cross-type coercion, so `1` and `"1"` still count as a change.
- `packages/formula/src/functions/logical.ts`, `nullValueFn`: Salesforce quirk: in string context, NULLVALUE is optimized away. It returns the first arg if non-null and non-empty, otherwise null (not the substitute).
