# One formula engine serves formula fields, validation rules and FormulaEval, with the org's blank, scale and date rules

## Context

The engine computes in its own value types, while the org keeps field scales, dates in the org's time zone and specific blank handling.

## Decision

formula-eval builds the record, schema and globals the formula reads, caches the registry and schema, and converts the result to what the field or return type holds. FormulaEval refuses or raises a Gap where the org's answer is not recorded (Gap `FormulaEval: a <type> result for the return type <kind>`).

## Consequences

Cached schemas must not be reused when a path goes through a lookup to several types. Rounding and trimming differ between a query and recalculateFormulas.

## In the code

- `packages/apex/classes/src/system/formula-builder.ts`, `sourceOf`: The values a formula reads, from the object it is evaluated over; for an SObject of another type, a record of the context type with every field blank, whatever the SObject holds under the same names (cases formulaeval/012, 037).
- `packages/apex/classes/src/system/formula-builder.ts`, `formulaField`: A `FormulaEval` formula keeps a blank number blank, unless the builder was told `treatNumericNullAsZero(true)`, and each built instance keeps the setting it was built with (cases formulaeval/038-040).
- `packages/apex/classes/src/system/formula-builder.ts`, `shortDecimal`: The Decimal the org computes for a number the engine computed in doubles, where the two agree (case formulaeval/019): a number with a fraction and at most 14 significant digits. Not recorded, so undefined: a whole number (the org's scale is 1 for a field's product, 0 for a literal, cases 021) and the org's repeating decimals (2 / 3 is 32 digits, case 020), which a double does not hold (Gap `FormulaEval: a number result for the return type DECIMAL`).
- `packages/apex/classes/src/system/formula-builder.ts`, `resultValue`: The result as Apex gets it. INTEGER and LONG cut the fraction off (case formulaeval/018); a DATE result is a Datetime at midnight GMT (case formulaeval/005).
- `packages/org/src/formulas/formula-eval.ts`, `FormulaSource.rollup`: A roll-up's value, for a source that computes it (a stored record); the others read what they hold.
- `packages/org/src/formulas/formula-eval.ts`, `EvalOptions.trim`: Drop the trailing zeros of a number result, down to the scale of the numbers read (recalculateFormulas).
- `packages/org/src/formulas/formula-eval.ts`, `EvalOptions.prior`: The record as it was saved before: what PRIORVALUE and ISCHANGED read. On an insert, the record itself.
- `packages/org/src/formulas/formula-eval.ts`, `MAX_NESTING`: Formulas of formula fields may refer to other formula fields; the org allows 10 levels.
- `packages/org/src/formulas/formula-eval.ts`, `RUNTIME_ERROR`: Errors the org shows as #Error! on the record: the field reads as null. Any other is a gap in the engine.
- `packages/org/src/formulas/formula-eval.ts`, `registry`: One registry for every evaluation: building one is costly, and nothing in it depends on the run.
- `packages/org/src/formulas/formula-eval.ts`, `schemaMaps`: The field types a formula sees, built on its first evaluation and kept: the same for every row, unless a path goes through a lookup to several types, where it depends on the parent's type.
- `packages/org/src/formulas/formula-eval.ts`, `Build.scale`: The largest scale among the Decimals the formula read: recalculateFormulas keeps at least that many decimals (case soql/128).
- `packages/org/src/formulas/formula-eval.ts`, `evaluateRaw.priorRecord`: The saved values PRIORVALUE and ISCHANGED read are the record's own fields; a path through a parent has no prior value.
- `packages/org/src/formulas/formula-eval.ts`, `evaluateRaw.localDate`: TODAY() and DATEVALUE(datetime) are dates in the org's time zone (its Organization row), not the running user's as Date.today() is (case soql/072).
- `packages/org/src/formulas/formula-eval.ts`, `place.lookup`: A polymorphic lookup names the parent's type: `Owner:User`.
- `packages/org/src/formulas/formula-eval.ts`, `place.next`: Without a parent the path still leads to a blank field of its type: `Parent__r.Score__c + 1` is 1 when blanks are zeroes (case soql/067).
- `packages/org/src/formulas/formula-eval.ts`, `labelsRecord`: `$Label.<Name>`: each custom label a formula reads, with its value. A package's formula reads its own label of the name first.
- `packages/org/src/formulas/formula-eval.ts`, `globalRecord.userDescribe`: The User object's field types, so a blank number field of the user reads as 0 when blanks are zeroes.
- `packages/org/src/formulas/formula-eval.ts`, `setupRecord`: `$Setup.<Setting>__c.<Field>__c`: a hierarchy custom setting's value for the running user, as `getInstance()` gives it (case dml/142).
- `packages/org/src/formulas/formula-eval.ts`, `fromFormula`: The engine's result as the field holds it: numbers rounded to the field's scale, empty text as null. A query keeps the scale's zeros (31.50); recalculateFormulas drops them (10, 0.4), down to the scale of the numbers it read (8.00) (cases soql/067, 070).
- `packages/org/src/formulas/composed-fields.ts`: A query composes these when it reads a row; a formula reads less of them, as the org does. A person's Name is blank in a flow formula, through a lookup or on the record, also for a User whose row holds one (case metadata/033). `FormulaEval` refuses it and `IsDeleted` with "Field ... does not exist" (case formulaeval/034), and the org refuses to deploy a formula field, validation rule or lookup filter that names either. A compound address is read by a formula field and a validation rule: not blank with any part, a geolocation with coordinates (case metadata/034); a flow formula that reads one gives an internal error in the org, so it is a Gap. What no org has answered (an email's Name, a template's FolderName, a person account's Name, an address of an SObject value) is a Gap. The Name of a Contact or a Lead joins FirstName, MiddleName, LastName and Suffix; a User's leaves the middle name and the suffix out (cases sobjects/207-211). A WHERE on the Name of a Contact or Lead that holds either part is a Gap: the org matched it against neither the composed Name nor any one part of it.
- `packages/org/src/formulas/formula-eval.ts`, `slotValue`: IsDeleted is the record's recycle-bin state, not a stored checkbox (#56).
- `packages/org/src/formulas/formula-host.ts`: The formulas take the org run and what only the running program knows: where it stands, custom labels and the org's domain.
- `packages/org/src/formulas/formula.ts`, `defaultFormulaValue`: A field's default formula (`Today() + 7`, `$RecordType.Name`) over a new record that holds nothing else. `recordType` is the record's: null when it has none, and undefined when it is not known, so that a default that reads it is a Gap. A picklist takes the value only if it is one of its own, letter for letter; any other name of a record type leaves it blank, a restricted picklist too (cases dml/359, 360). Another formula's unlisted value, and a multi-select picklist, are a Gap.
- `packages/org/src/formulas/formula.ts`, `defaultReadsRecordType`: Whether a field's default formula reads `$RecordType`: what is recorded of a picklist's default formula is recorded of these.
- `packages/org/src/formulas/formula.ts`, `recordTypeSource`: `$RecordType` in a default value: the record type's master label, developer name and Id of 15 characters, in every language (cases dml/359, tests/Tst_RecordTypeDefaultLanguage); each blank without a record type.
- `packages/org/src/formulas/formula.ts`, `sobjectSource.rollup`: A roll-up the value holds is read as held; one it lacks is the saved record's, if it has an Id (case soql/128).
- `packages/org/src/formulas/formula.ts`, `recalculate.results`: Every value first, then the writes: a formula that fails leaves every record as it was.
- `packages/org/src/formulas/formula.ts`, `recalculate`: Written past readOnly: the org recalculates formulas of records it will not let Apex edit.
