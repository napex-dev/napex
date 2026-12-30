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
- `packages/flow/src/resources/conditions.ts`, `textTest`: StartsWith and EndsWith ignore case; a null on either side meets them never, an empty part is met by any text, the empty one included (cases dml/1184, triggers/071).
- `packages/flow/src/resources/conditions.ts`, `comparedText`: What StartsWith and EndsWith compare with when the right side is no text: `true`, `2024-01-05`, `2024-01-05T18:30:00Z` without its milliseconds, or the text a number carries (cases dml/1185, 1189).
- `packages/flow/src/resources/number-text.ts`: A number carries its text from where it came, and an assignment or a subflow input hands it on. Given by Apex to `Flow.Interview` it is as given, 5 as `5` and 10000000 as `10000000`, though it reads back as 5.0 and 1.0E+7. Held by the flow itself (a literal, default or constant) it is the shortest text of a Double, `5` for 5.00 and `1.0E+7` for ten million. A number field of a Get Records or of `$Record` after the save, and a Number formula, have all the decimals they declare, `5.00` (cases dml/1185, 1188-1190, triggers/072). Any other number has no text and is a Gap: a currency field, `$Record` before the save, a field the flow writes, a record variable's field, an output of a subflow or an Apex action, an input of an `Invocable.Action`, a default that names another variable.
- `packages/flow/src/resources/number-text.ts`, `withoutText`: The text is dropped where a number leaves the flow, into a record, an Apex action or an output, so that it never comes back as another number's.
- `packages/flow/src/resources/number-text.ts`, `sum`: Add takes a number field of a saved record, read straight from it, onto a Number variable of the same scale (case dml/1188). Every other sum, a formula's value added and one in an output variable included, is a Gap until it is recorded.
- `packages/flow/src/resources/number-text.ts`, `textOnly`: A sum, and a Number default of ten million or more, is recorded only as the text StartsWith and EndsWith compare with (cases dml/1188, 1190). `compileComparedValue` in `references.ts` reads it for those two; every other read, an assignment, a subflow input, another default or a second Add, is a Gap. Such a default is a Gap at the start for a Currency or an output variable.
- `packages/flow/src/resources/conditions.ts`, `OPERATORS.IsEmpty`: A null collection is empty and one of a single null is not; a null to compare with meets it never (case dml/1186). The org deploys it for collections only, and not in entry conditions.
- `packages/flow/src/resources/conditions.ts`, `compileIsChanged`: IsChanged on a field of `$Record`: it differs from the same field of `$Record__Prior` by Apex `==`, so a text changed only in case is not changed; on an insert nothing is (cases triggers/047, 049). On any other reference, or with a value that is not a boolean, its gap.
- `packages/flow/src/running/entry.ts`, `LITERALS`: The operators an entry condition takes, with the kinds of value each takes; any other raises its gap when the flow is considered. The org's entry conditions have no IsBlank (a deploy refuses it). Conditions are compared as conditions, never as a formula: an active entry formula comparing a bare picklist does not even deploy (case triggers/048).
- `packages/flow/src/running/entry.ts`, `RECORDED_FIELD_TYPES`: The field types each text operator is recorded on. StartsWith and EndsWith test the stored text, a lookup's 18-character Id and a multi-select's `Red;Blue` too (cases triggers/071, 073). In is met never and NotIn always, whatever the field and the literal hold, null included (cases triggers/071, 074). On a number, checkbox, multi-select or lookup field the org deploys In and NotIn and then ends every save with an UNKNOWN_EXCEPTION no catch sees, which is a Gap, as is any other type. A Decision with either does not deploy.
- `packages/flow/src/elements/records/record-lookup.ts`, `compileRecordLookup.batch.perform`: Found nothing, into a variable the flow named: it keeps what it held unless assignNullValuesIfNoRecordsFound is true, for one record (case dml/232) and for many (case dml/365).
