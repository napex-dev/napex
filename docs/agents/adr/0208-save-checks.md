# Save checks run in the order and with the exemptions the recordings pin

## Context

A row can fail validation rules, required fields, duplicate rules and unique fields, and rows of one DML call see each other.

## Decision

Each check is given the record as it would be stored, the rows pending in the same attempt and those still to come, and reports errors as the org orders them.

## Consequences

Changing when a check sees a row, or which errors suppress others, changes what a partial save returns.

## In the code

- `packages/org/src/saving/checks/required-fields.ts`, `isRequired`: A field the org requires on save (cases dml/003, 018, 022). One it fills on create is exempt only while the record leaves it out: a record that sets it to null still lacks it (a required picklist with a default value, a record saved with it null: the org refuses).
- `packages/org/src/saving/checks/required-fields.ts`, `requiredErrors`: The row's missing required fields as one error, in the describe's order: the order the org lists them in (case dml/143).
- `packages/org/src/saving/checks/required-fields.ts`, `requiredErrors.blank`: An empty string is no value (case dml/143).
- `packages/org/src/saving/checks/checked.ts`, `SaveCheck.set`: The lowercase names of the fields the saved record itself sets.
- `packages/org/src/saving/checks/save-checks.ts`, `SaveCheck.fields`: The record as it would be stored: what it held before, then what is set now, as its before triggers left it.
- `packages/org/src/saving/checks/checked.ts`, `SaveCheck.pending`: The rows of this attempt that passed the checks and are stored after them: the unique check sees them as stored.
- `packages/org/src/saving/checks/checked.ts`, `SaveCheck.gaveUp`: Filled by the unique check: the Ids of the later rows whose unique value a row was let take, because they give it up.
- `packages/org/src/saving/checks/checked.ts`, `PendingRow.id`: The Id it is stored under: an insert is given its Id only when a row collides with it.
- `packages/org/src/saving/checks/save-checks.ts`, `customValidationErrors`: The errors the validation rules, the required fields and the save path's own checks give a row: the custom validation phase. A row that fails validation rules reports those and nothing else (case dml/143: a row that also lacks required fields reports only the rule). `system` is the checks the save path made before this decision: field lengths, lookups and the like.
- `packages/org/src/saving/duplicates/standard-contact-match.ts`: The standard Contact matching rule of a new org, as far as cases soql/318 and tests/Tst_S88Matching settle it: a certain match, a certain non-match, or a Gap. The org gives the rule no items (a query of MatchingRuleItem returns none), so only searches show what it does. Its fuzzy methods (nicknames, typos) are not built: a pair they would have to decide raises.
- `packages/org/src/saving/duplicates/standard-contact-match.ts`, `emailKey`: An email as its match key may hold it: the publication's examples drop punctuation and a subdomain.
- `packages/org/src/saving/duplicates/standard-contact-match.ts`, `phoneKeys`: A phone as its match key holds it: without a leading 1 and the last four digits.
- `packages/org/src/saving/duplicates/standard-contact-match.ts`, `comparesNothing`: Whether no clause can hold for the record: each needs one of these, and a blank matches nothing.
- `packages/org/src/records/run/trigger-context.ts`, `TriggerContext`: One trigger event's context: Trigger.new, Trigger.old and their maps are made once per event. `trigger` is the one that is running, and `ids` are those of the event's records.
- `packages/org/src/records/run/run-state.ts`, `SaveState.triggers`: The run-state key of the trigger contexts, innermost last: DML in a trigger fires triggers of its own.
- `packages/apex/classes/src/system/trigger.ts`, `prop`: A property of the current trigger context. Outside a trigger every one is null, except isExecuting (case triggers/015).
- `packages/org/src/saving/checks/unique-fields.ts`, `keyOf`: What two values of a unique field are compared by: text without regard to case unless the field is case sensitive (`Dup-1` and `dup-1` collide), a number by its value. A blank has no key.
- `packages/org/src/saving/checks/unique-fields.ts`, `holdersOf`: The object's records as a row finds them: the stored ones, as the rows of this attempt that passed the checks before it will store them (they are stored after the checks).
- `packages/org/src/saving/checks/unique-fields.ts`, `uniqueErrors.sets`: A value that a row this call has still to store gives up is free: two records may swap values in one call (case dml/147).
- `packages/org/src/saving/checks/checked-org.ts`, `formulas`: A rule as the formula it is: a checkbox formula, built once per rule so the parsed formula and its field types are kept. A rule has no setting for blanks: a blank number is blank, and zero is not (case dml/142).
- `packages/org/src/saving/checks/validation-rules.ts`, `validationErrors`: One error for each rule the row fails, in the order the schema lists the rules: the org reports every one (case dml/142).
- `packages/org/src/saving/checks/checked-org.ts`, `validationFailures.before`: A new record has no saved values: PRIORVALUE reads its own, and nothing ISCHANGED.
