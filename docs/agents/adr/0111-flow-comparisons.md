# Flow conditions use the org's own rules for null, blank, text case and empty collections

## Context

Recorded cases show that these differ from Apex and from formulas.

## Decision

EqualTo and NotEqualTo, orderings, IsBlank, IsNull and IsChanged each follow the recorded null and case rules, and any other pair of values raises a Gap. A Get Records that found nothing is null to IsNull, while an empty collection variable is not.

## Consequences

One shared generic comparison would be wrong for several operators.

## In the code

- `packages/flow/src/resources/conditions.ts`, `equality`: EqualTo and NotEqualTo of two values: a null equals only a null, whatever the other side's type, an empty text, 0 and false included (case dml/244); two numbers, two texts (without regard to case, case dml/171) or two booleans compare; any other pair raises `gap`. A null field meets an entry condition's EqualTo never and NotEqualTo always (cases triggers/041, 048, 052).
- `packages/flow/src/resources/conditions.ts`, `isFoundCollection`: Whether a reference names the collection a Get Records of many records stored automatically. One that found nothing is null to IsNull, though it reads as an empty collection everywhere else; an empty collection in a variable is not null (case dml/365).
- `packages/flow/src/resources/conditions.ts`, `OPERATORS`: The one table of Decisions and entry conditions. Contains on texts ignores case; a null on either side meets it never, an empty text to find is met by any text, the empty one included (cases triggers/054, dml/1014). An ordering with a null is false (cases dml/171, 1015, triggers/041). IsNull: a null or an empty text (case triggers/047); without a boolean to compare with it raises its gap. IsBlank: a null, or a text of nothing but spaces; a false checkbox is not blank (case dml/252).
- `packages/flow/src/resources/conditions.ts`, `compileIsChanged`: IsChanged on a field of `$Record`: it differs from the same field of `$Record__Prior` by Apex `==`, so a text changed only in case is not changed; on an insert nothing is (cases triggers/047, 049). On any other reference, or with a value that is not a boolean, its gap.
- `packages/flow/src/running/entry.ts`, `LITERALS`: The operators an entry condition takes, with the kinds of value each takes; any other raises its gap when the flow is considered. The org's entry conditions have no IsBlank (a deploy refuses it). Conditions are compared as conditions, never as a formula: an active entry formula comparing a bare picklist does not even deploy (case triggers/048).
- `packages/flow/src/elements/records/record-lookup.ts`, `compileRecordLookup.batch.perform`: Found nothing, into a variable the flow named: it keeps what it held unless assignNullValuesIfNoRecordsFound is true, for one record (case dml/232) and for many (case dml/365).
- `packages/flow/src/elements/records/record-filter.ts`, `conditionOf`: Each filter gives the condition it is met by and the one its NOT is met by, and a NOT over a join is pushed down to them. A null field can meet neither: In and NotIn with a blank in a list of texts leave it out both ways, unlike Apex SOQL, where `IN (null)` finds it (case dml/1188).
- `packages/flow/src/elements/records/list-and-text-filters.ts`, `textFilter`: Contains, StartsWith and EndsWith trim spaces, tabs and newlines off the text and take `%`, `_` and `\` as plain characters. A blank text is met by every field that has a value (cases dml/1184, 1188), so an Update Records with one updates them all (case dml/1187). On an Id field the org faults on every run (case dml/1189).
- `packages/flow/src/elements/records/list-and-text-filters.ts`, `listed`: A list that is null, unset or empty holds nothing, so NotIn is met by every row (cases dml/1185, 1186). Blanks in a list of Ids or a null as the only number are passed over; a null beside a number crashes the org, so it is a gap. A text that is no Id faults, also beside a valid one (case dml/1186).
- `packages/flow/src/elements/records/list-and-text-filters.ts`, `isIn`: In with a single value is never met, whatever the value, while NotIn takes it as a list of one, trimmed (case dml/1189). Recorded as is: no wider rule explains it.
