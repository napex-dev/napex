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
- `packages/flow/src/resources/conditions.ts`, `comparedText`: What StartsWith and EndsWith compare with when the right side is no text: `true`, `2024-01-05`, `2024-01-05T18:30:00Z`, a number with the decimals it has (case dml/1185). A Datetime with milliseconds, a number with an exponent and one that ends in a decimal zero are Gaps.
- `packages/flow/src/resources/conditions.ts`, `compileCompared`: A number given to a `Flow.Interview` is compared as it was given, 5 as `5` and 5.00 as `5.00`, though both read back as 5.0 (cases dml/1185, core/214). `Frame.givenNumbers` keeps that text until something writes the variable; a number that got its `.0` any other way is a Gap.
- `packages/flow/src/resources/conditions.ts`, `OPERATORS.IsEmpty`: A null collection is empty and one of a single null is not; a null to compare with meets it never (case dml/1186). The org deploys it for collections only, and not in entry conditions.
- `packages/flow/src/resources/conditions.ts`, `compileIsChanged`: IsChanged on a field of `$Record`: it differs from the same field of `$Record__Prior` by Apex `==`, so a text changed only in case is not changed; on an insert nothing is (cases triggers/047, 049). On any other reference, or with a value that is not a boolean, its gap.
- `packages/flow/src/running/entry.ts`, `LITERALS`: The operators an entry condition takes, with the kinds of value each takes; any other raises its gap when the flow is considered. The org's entry conditions have no IsBlank (a deploy refuses it). Conditions are compared as conditions, never as a formula: an active entry formula comparing a bare picklist does not even deploy (case triggers/048).
- `packages/flow/src/running/entry.ts`, `LISTED_TYPES`: In is met never and NotIn always, whatever the text or picklist field and the literal hold, null included (case triggers/071). On a number, checkbox or multi-select field the org deploys them and then ends every save with an UNKNOWN_EXCEPTION no catch sees, which is a Gap, as is any other type. A Decision with either does not deploy.
- `packages/flow/src/elements/records/record-lookup.ts`, `compileRecordLookup.batch.perform`: Found nothing, into a variable the flow named: it keeps what it held unless assignNullValuesIfNoRecordsFound is true, for one record (case dml/232) and for many (case dml/365).
