# JSON.deserialize accepts and refuses values the way the org does

## Context

The org coerces some mismatched values, drops others silently and refuses the rest with specific messages, and its date spellings are lenient.

## Decision

Typed reading converts the parsed tree using recorded rules for numbers, Blobs, dates, Maps, SObjects, child query results and Database result types.

## Consequences

Stricter or more lenient parsing is a behaviour change even when it looks like a fix.

## In the code

- `packages/apex/classes/src/json/json-dates.ts`, `DATE`: The pieces a text is read in; the error names the text from the first piece that does not match.
- `packages/apex/classes/src/json/json-dates.ts`, `DATETIME`: After the `T` the time and its zone are both optional, and a time may stop at its hour or minute (case json/112).
- `packages/apex/classes/src/json/json-dates.ts`, `dayOf`: `2018-8-28` and `2018-08-28`; a Datetime also takes a date alone, as its midnight in GMT.
- `packages/apex/classes/src/json/json-dates.ts`, `instantOf`: The instant of a text the Datetime pieces match to its end. A text without a zone is GMT, whatever the user's zone (case json/112).
- `packages/apex/classes/src/json/json-dates.ts`, `deserializeTemporal`: A Time without its Z is the user's local time of day, at the zone's offset of 1970-01-01 (case json/112).
- `packages/apex/classes/src/json/json-results.ts`, `NULL_ERRORS`: The types whose getErrors() is null when the JSON had no `errors`; the others give an empty list (case dml/243).
- `packages/apex/classes/src/json/json-sobject.ts`, `deserializeSObject`: The value of one field. A number or boolean is read into a String field as its text, a decimal in range is cut in an Integer field (cases json/017, 159); the rest is the typed reader's.
- `packages/apex/classes/src/json/json-sobject.ts`, `deserializeSObject`: A JSON number is read into a Decimal field as a double: `3` prints 3.0 (case json/022).
- `packages/apex/classes/src/json/json-sobject.ts`, `blobFieldError`: A value for a Blob field of an SObject is always refused, as a string and as the object serialize writes (case json/037). Jackson names the place it had read to: after the `{` of the record or after the value before this member, one past it.
- `packages/apex/classes/src/json/json-sobject.ts`, `inlined`: The members of a record's JSON object with each member that names no field, parent or child list and holds an object replaced by that object's members, in place (`{"CronTrigger": {...}}` reads as the record itself, later members overriding earlier ones: case json/050).
- `packages/apex/classes/src/json/json-sobject.ts`, `deserializeSObject`: A record from a JSON object: `attributes` skipped, unknown fields ignored (strict: refused), parents and child lists built too; its fields print in hash order (cases json/007, 009).
- `packages/apex/classes/src/json/json-sobject.ts`, `deserializeSObject`: JSON preserves arbitrary Id text, including foreign prefixes (json/031-032). Text of 15 characters with a zero where an Id has one gains its suffix, whatever else it holds (cases json/159, 161).
- `packages/apex/classes/src/json/json-sobject.ts`, `deserializeSObject`: a type the lookup does not reference is dropped (case json/015)
- `packages/apex/classes/src/json/json-sobject.ts`, `deserializeNamedSObject`: A record read into plain `SObject`: its type is the one `attributes` names, wherever in the object it stands; with none the org refuses (cases json/022, 033).
- `packages/apex/classes/src/json/json-sobject.ts`, `queryResult`: A child relationship's QueryResult (`{"totalSize", "done", "records"}`, case json/016, 019). Records count only when `totalSize` is there, and the list can be read only when `done` is true.
- `packages/apex/classes/src/json/json-sobject.ts`, `queryResult`: `done` and `totalSize` may be text, as a copy through JSONGenerator.writeString leaves them (case json/042).
- `packages/apex/classes/src/json/json-sobject.ts`, `queryResult`: Every record is read, but only a counted result keeps them (cases json/018, 019).
- `packages/apex/classes/src/json/json-typed.ts`, `deserializeEnum`: An enum is read by name in any letter case only inside another value; at the top a text is "Malformed JSON" and an object is null (cases json/115-117). `RECORDED_ENUMS` holds each native enum's name as its error writes it, `cache.Visibility` included; one not listed is a Gap.
- `packages/apex/classes/src/json/json-typed.ts`, `parseDecimal`: `1.50` keeps its scale; `1e2` is 1 with scale -2, printed 1E+2 (case json/004).
- `packages/apex/classes/src/json/json-typed.ts`, `shapeError`: The error for a value of the wrong shape (cases json/013-015, tests/Tst_JsonInner): at the top it is "Malformed JSON"; inside another value it names the type and where the parser stood.
- `packages/apex/classes/src/json/json-typed.ts`, `typed`: A node read as an Apex type; text that went wrong inside it is an error once the values before it are read (case json/026).
- `packages/apex/classes/src/json/json-typed.ts`, `typedValue`: A bare Blob, one in a Map or a List is its base64 text (case json/037).
- `packages/apex/classes/src/json/json-whole.ts`, `readWhole`: An Integer or Long inside another value is the text of its number or string as Java's parseInt takes it, or "For input string" at the place of the value's separator (cases json/012, 157). Alone, a number is cut when its double is in range and refused as a "Numeric value" when not, a string is trimmed, and an empty one is null (cases json/157, 160).
- `packages/apex/classes/src/json/json-places.ts`, `placeAfter`: A number or boolean that ends the text has the reader look for more, so its column counts the text twice (cases json/157, 158, 160).
- `packages/apex/classes/src/json/json-ids.ts`, `heldId`: 18 characters are judged by their checksum alone, so `001-00000000001AAA` is an Id; 15 must have the form of one (cases json/158, 160).
- `packages/apex/classes/src/json/json-sobject-field.ts`, `readWholeField`: Integer and Long fields follow one rule. A record read through `SObject`, or at or below a polymorphic parent, goes through a tree first: its numbers wrap, and a refusal has no place (cases json/159-161, 166, 167).
- `packages/apex/classes/src/json/json-sobject.ts`, `parentPlace`: A refusal below a parent record, however deep, names `<unknown>` instead of the type; child lists alone keep it. Text below a polymorphic parent is refused as `null value null`, and ends the transaction when that parent is itself read through a tree (cases json/166, 167, 169).
- `packages/apex/classes/src/json/json-typed.ts`, `PLATFORM_INTERFACES`: The platform interfaces whose refusal is recorded, spelled as the error writes them (cases json/150, 151). One not listed is a Gap.
- `packages/apex/classes/src/json/json-typed.ts`, `refuseAbstract`: An interface or abstract class refuses any value but null at the top; inside another value only an object, and the rest are shape errors (cases json/150, 151).
- `packages/apex/classes/src/json/json-typed.ts`, `nullElement`: A null element of a List, Set or Map is kept when its type is a primitive, Date, SObject or enum, and refused for a class, an interface or a collection. Some platform classes are refused as a class is, others as unsupported in JSON; a Database or Approval result and SingleEmailMessage end in an internal error in the org, so they and every class not listed are a Gap. A field takes null of any type (cases json/152, 153).
