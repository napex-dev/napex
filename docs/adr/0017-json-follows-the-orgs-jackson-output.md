# JSON follows the org's Jackson output, orders included

`System.JSON` lives in `packages/stdlib/src/json.ts`. It builds a tree from the value, then writes it compact or pretty. Parsing gives the same tree, and `deserializeUntyped` and `deserialize` read values from it. The org's JSON is Jackson's. Its error messages and its pretty format are Jackson's too, so napex copies them where cases record them.

The orders the org writes in are not the orders a reader would guess. Cases `json/*` record them:

- **Maps** serialize in reverse insertion order: `{'z'=>1, 'a'=>2}` is `{"a":2,"z":1}` (001, 010).
- **Apex objects** write the superclass's fields first. Within each class the fields go in reverse alphabetical order. Transient fields are left out. Properties with a getter body are written through the getter. `serialize(o, true)` drops null fields (002, 011).
- **SObjects** write `attributes` (`type`, plus `url` with API version 68.0 once the record has an Id), then the fields in the order they were set, then the parent records. Nulls stay even with `suppressApexObjectNulls` (003).
- **Deserialized SObjects** keep their fields in a Java HashMap keyed by the describe's spelling. So they print, serialize and list `getPopulatedFieldsAsMap()` in hash order, and a field set later joins that order. `SObjectState.hashOrder` and `orderedFields` model the HashMap, including the resize past 12 fields (009).

Typed `deserialize` builds Apex objects without running constructors or field initializers, but it calls property setters (011). Unknown keys are ignored. `deserializeStrict` refuses them with `Unknown field: Item.other` (008), and on an SObject with `No such column 'Zzz' on sobject of type Account` (018). A number in quotes is read into a number field (006); a number or boolean into a String field of an SObject is read as its text (017). SObject parents and child lists live in `json-sobject.ts`: a polymorphic parent such as `Owner` needs `attributes.type` (015), and a child list is a QueryResult that can be read only when it is `done` (016, 019). `NativeContext.userFields` and `blankObject` give the stdlib this view of user objects.

## Considered options

- **Insertion order everywhere.** Simpler, but cases 001, 002 and 009 show three other orders. Tests that compare serialized JSON with a literal would pass locally and fail in the org.
- **Serialize Apex objects in the interpreter.** It already knows user classes. But JSON is a platform class like the others, so the stdlib owns it, and the interpreter only exposes fields through the plugin API.

## Consequences

- The `url` attribute uses API version 68.0, the scratch org's. An org whose code runs at another version writes that version instead. Not modelled.
- Gaps: a number that does not parse into an Integer field (the org says `For input string: "abc" at [line:1, column:2]`, json/012, and the column is not understood), malformed JSON other than an unexpected `}`/`]`/`,`/`:`, `Object`-typed fields (the org refuses them), and serializing a record with child records.
- `Map<String, Object>` prints as `Map<String,ANY>` as a Type (ops/040). Debug output of Maps still sorts keys (collections/011).
