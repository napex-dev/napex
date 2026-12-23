# Formulas run on a vendored copy of sf-formula-parser

Formula fields and `Formula.recalculateFormulas` need a Salesforce formula engine: lexer, parser, about 90 functions, relationship paths, `$User`-style globals and the org's null rules. The mirror already holds each formula's text (`FieldInfo.formula`).

[sf-formula-parser](https://github.com/jetstreamapp/sf-formula-parser) (MIT, TypeScript, one dependency: `re2js` for `REGEX`) is a complete engine of that shape. Run over every formula field of a large org, it parsed all of them and evaluated nearly all, but its evaluator differed from the org on the points Napex cares about most: numbers were JS floats (`0.1 + 0.2 = 0.3` was false), `treatBlanksAsZeroes` was accepted and ignored, date arithmetic with a blank threw, and `REVERSE` was missing.

So it is copied into `packages/formula` and Napex changes it in place. `packages/formula/VENDORED.md` records the upstream version and every change.

`packages/stdlib/src/formula.ts` runs it:

- **SOQL** computes a formula field when it reads one, in SELECT, WHERE and ORDER BY, from the stored record and its parents in the run's org store. A stored record holds no formula values.
- **`Formula.recalculateFormulas`** computes every formula field of each SObject in place, reading parents through their lookup Ids (or the parent records the SObject holds).
- A number result is rounded HALF_UP to the field's scale. A query keeps the scale's zeros (`31.50`); recalculateFormulas drops them (`10`, `0.4`) (cases soql/067, 070).
- An error the org shows as `#Error!` (division by zero, a bad date) reads as null. Any other engine error is a not-implemented gap, as is a formula reading `$Label`, `$Setup`, `$CustomMetadata`, `$Permission` or a `$` global other than `$User`.
- `TODAY()` and `DATEVALUE` of a Datetime give the date in the org's time zone, the `TimeZoneSidKey` of its Organization row (the mirror's setup record), and the running user's only if the run has no Organization row; `TEXT` and `TIMEVALUE` of a Datetime are GMT (case soql/072).
- One function registry serves every evaluation, and each formula field's field types (a `SchemaMap`) are built once and kept.
- `$User` gives the running user's Id and its time zone, locale and language from the run's user settings; its other fields come from the run's User record, if there is one.

**Blanks.** Whether a formula reads a blank number field as 0 is a per-field setting the describe does not show. The mirror reads it from the Tooling API (`CustomField.Metadata.formulaTreatBlanksAs`, one field per subrequest, formula fields only) and from source. The org reports BlankAsBlank as null, and a field deployed without the setting is BlankAsBlank (checked in the conformance scratch org; case soql/071), so BlankAsBlank is the default wherever the setting is missing. Building the mirror lists every formula field whose setting it could not read under `skipped`; the mirror stays complete, as its objects are all there.

## Considered options

- **Depend on the npm package and send fixes upstream.** Each conformance fix would wait on a release, and the number model may need to change more deeply than upstream wants.
- **Write an engine from scratch.** The parser and function library are most of the work and upstream's are sound; its tests include cases from Salesforce's own formula-engine.
- **Carry formula numbers as Decimal throughout.** The faithful model, but it touches every function. Exact `+ - * MOD` on operands of up to 15 digits fixes the cases seen so far; division stays a float. Revisit if a conformance case shows a difference.

## Consequences

- The vendored files keep upstream's layout and style, not this repo's module rules, so upstream fixes can still be compared and copied in by hand.
- The formatter was dropped; Napex has no use for it.
- A mirror built before this change has no blank settings: its formulas read blanks as blanks until it is built again, except fields the project has as source.
- The formula engine's own default (blanks as zeroes) is not the org's; Napex always passes the field's setting.
