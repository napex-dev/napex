# An optional describe-compatible schema types field values before the formula sees them

## Context

Raw record values are plain JSON, so a picklist and a text field, or a date and a string, look the same.

## Decision

The schema is compatible with describeSObject().fields and is keyed by relationship path, with $record for the current object. Picklist values are marked as boxed strings and date, datetime and time strings are converted only when they are strictly valid. A built SchemaMap can be shared across evaluations.

## Consequences

Internal evaluation keeps the markers so operators and functions can reject picklists, and the public evaluate unwraps them. The prior record is resolved with the same typing.

## In the code

- `packages/formula/src/evaluator/context.ts`, `EvaluationOptions`: default: true
- `packages/formula/src/evaluator/context.ts`, `EvaluationOptions.schema`: Optional field schema for type-aware validation. Compatible with describeSObject().fields. A built SchemaMap is reused as is.
- `packages/formula/src/evaluator/evaluator.ts`, `Evaluator.constructor`: A SchemaMap built once can be shared by many evaluations (Napex evaluates one formula per row).
- `packages/formula/src/evaluator/evaluator.ts`, `Evaluator.evaluateNode`: Internal evaluation — preserves picklist markers for type checking through the call chain.
- `packages/formula/src/evaluator/evaluator.ts`, `Evaluator.applySchemaMarkers`: Coerce values to Date objects when schema declares date/datetime. Parsing is strict: the whole string must match and every component must be in range, so an impossible value such as "2024-02-31" is left as the string it was rather than rolled over into a different date.
- `packages/formula/src/evaluator/evaluator.ts`, `Evaluator.applySchemaMarkers.dateMatch`: Date-only "YYYY-MM-DD" stays date-only even when the schema says datetime
- `packages/formula/src/evaluator/evaluator.ts`, `Evaluator.applySchemaMarkers`: The components are only validated here; `Date` does the parsing so the offset is applied.
- `packages/formula/src/evaluator/evaluator.ts`, `Evaluator.applySchemaMarkers.d`: Without a zone `Date` would read the string as local time, so the result would depend on the host. Read it as UTC, the same as the space-separated form below.
- `packages/formula/src/evaluator/evaluator.ts`, `Evaluator.applySchemaMarkers.match`: Salesforce time format: "HH:mm:ss.SSSZ" — parse to milliseconds since midnight. Anything else, or a component out of range, stays a string.
- `packages/formula/src/evaluator/schema.ts`: Schema types for optional field-type-aware validation. The FieldSchema interface is intentionally compatible with the Salesforce `Field` type from the describeSObject() API, so users can pass `describe.fields` directly.
- `packages/formula/src/evaluator/schema.ts`, `SchemaInput`: Schema input — either a flat array (current object only) or a map keyed by relationship path. Flat array (backwards compatible):   schema: \[{ name: 'Name', type: 'string' }\] Relationship map:   schema: {     '$record': \[{ name: 'Name', type: 'string' }\],    // current object     'Account': \[{ name: 'Name', type: 'string' }\],     // Account relationship     '$User': \[{ name: 'FirstName', type: 'string' }\],  // $User global   }
- `packages/formula/src/functions/logical.ts`, `sameValue`: Picklist markers are boxed strings
- `packages/formula/src/functions/logical.ts`, `isChangedFn`: The prior value is resolved by the evaluator, so it gets the same schema typing as the current one.
