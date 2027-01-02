# Value semantics follow recorded org behaviour, not JavaScript or Java defaults

## Context

Apex equality, ordering, concatenation, null handling, Ids and dates differ from the host language in many places. The org's Decimal `/` has its own precision and scale rules.

## Decision

Each rule is implemented as the org was recorded to behave: Ids are Strings held as 18 characters, field order follows declaration and inheritance, and null and parent-record reads are not uniform errors. Exact quotients keep the scale the operands imply; the rest have 33 significant digits, rounded half-even. A zero dividend keeps a negative scale.

## Consequences

Simplifying any of these rules breaks a conformance case. Using a JavaScript or library default for division would change printed results.

## In the code

- `packages/apex/model/src/ids.ts`, `shortIdValue`: An Id from JSON.deserialize is the 18-character Id in every way but one: as text it prints 15 (cases json/158, 160, 162, 163).
- `packages/apex/model/src/ids.ts`, `spelledOut`: Such an Id is written anew from its 15 characters when it becomes a String, a Map key or an SObject field. Text that has no form of an Id, `000000000000000` among it, stays as it is, and reading it from a List or Set as an Id throws (case json/165).
- `packages/apex/values/src/collections/collections.ts`, `spellOutIds`: A List or Set spells out the Ids it holds when it is printed, serialized, compared with `==`, bound after IN, or given to delete, undelete, merge, emptyRecycleBin, findDuplicatesByIds or Test.setFixedSearchResults. Copying, searching, joining and sorting leave them, and so do `equals` and `hashCode` of a Set, though not of a List (cases json/163-165, 168, tests/Tst_FixedSearchMadeIds).
- `packages/apex/values/src/collections/collections-store.ts`, `sameSpelledOut`: A deserialized Id is found by its spelled-out text, so a Set, List or Map still finds one of odd form after it was printed (case json/168).
- `packages/apex/interpreter/src/operators/decimal-divide.ts`, `divideDecimals`: `a / b` as the org computes it: exact quotients keep the scale the operands imply, the rest 33 significant digits.
- `packages/apex/interpreter/src/operators/decimal-divide.ts`, `divideDecimals`: a negative scale prints as 0E+2 (case numbers/101)
- `packages/apex/interpreter/src/calls/places.ts`, `Place.parent`: A parent record reached through a relationship field (`c.Account`). A field read through it while it is null is null, not an error (cases sobjects/019, 028).
- `packages/apex/interpreter/src/program/declarations.ts`, `members`: Fields and properties in source order: the order objects store and print them in.
- `packages/apex/interpreter/src/program/declarations.ts`, `fieldKey`: The storage key of a field in an object. Fields declared by a superclass are prefixed with its simple name, which is also how Apex prints them: `Square:[Shape.label=shape, size=3]` (cases inherit/004, 030, 035).
- `packages/apex/interpreter/src/program/type-names.ts`, `PRIMITIVE_NAMES`: The primitive types a cast or instanceof can name, lowercase. Id is a String at runtime (docs/explanation/design/data.md).
- `packages/apex/interpreter/src/program/type-names.ts`, `formatTypeTight`: As TypeException messages print types: `Map<String,Integer>` (case ops/011).
- `packages/apex/interpreter/src/compile/compile-assign.ts`, `indexPlace.get.asId`: A List\<String> read as a List\<Id> gives the 18-character Id of the text it holds (cases types/150, 151).
- `packages/apex/interpreter/src/compile/compile-names.ts`, `isOwnStorage`: Whether `e` is `this.p` inside p's own accessor, which reads its storage, as the bare name does (case objects/040).
- `packages/apex/interpreter/src/compile/compile-names.ts`, `indexCode`: A List\<String> read as a List\<Id> gives the 18-character Id of the text it holds (cases types/150, 151).
- `packages/apex/interpreter/src/compile/compile-operators.ts`, `binaryCode`: Two null strings concatenate as `nullnull` (case strings/021).
- `packages/apex/interpreter/src/compile/compile-operators.ts`, `coalesce`: `a ?? b`: the right side runs only when needed and takes the left side's type: `Double x = null; x ?? 1` is 1.0 (cases ops/002, 004).
- `packages/apex/interpreter/src/compile/compile-operators.ts`, `coalesce`: A list straight from a query (brackets, `Database.query`, `Database.queryWithBinds`) without rows counts as null to `??` and to `?.` before a field; held in a variable or returned by a method it is an ordinary list (cases soql/515-517). An empty list of child rows is null to `??` too, even on a held record: a Gap (case soql/518).
- `packages/apex/type-checker/src/database/results.ts`, `coalescedRows`: A query beside `x` in `??`, on either side, has the type of `x` when that is a record, SObject, Object or `List<Object>`, and a list on the left keeps its own type. Otherwise `query ?? list` is the query's list, which a record variable or parameter still takes as its one row, also when the list is the fallback's (cases soql/516, 519-522, compile/320-322). A row of another object than the record beside it, which only `Database.query` can find, is a Gap (Gap `?? of a query that finds <object> beside <object>`).
- `packages/apex/interpreter/src/compile/compile-operators.ts`, `ordered.stringNulls`: Two null strings compare equal for \<= and >=. Null numbers and dates never do (ops/102-103).
- `packages/apex/interpreter/src/compile/compile-operators.ts`, `idEquals`: An Id against the 15-character text of it compares as Ids, and so does anything held as an Object (cases sobjects/053, types/192); a String against that text does not. Undefined when neither side is that pair.
- `packages/apex/interpreter/src/compile/compile-operators.ts`, `boxedEquals`: `==` with a side declared Object compares Datetimes to the second (case dates/116), enum values by name, and texts that are Ids as Ids (cases core/203, 205). Undefined when neither side is declared one.
- `packages/apex/interpreter/src/compile/compile-calls.ts`, `comparedBySystem`: `equals` and `hashCode` called on a value declared Object, Id, a number, a Boolean or a date are System.equals and System.hashCode. So a null one throws `Argument 1 cannot be null`, not the null dereference of a String (case numbers/241), and a String held as an Object ignores case (case core/204).
- `packages/apex/interpreter/src/operators/value-semantics.ts`, `systemEquals`: A null first argument is refused, a null second one is unequal, though an own `equals` is still asked (cases core/200, 202). A Decimal against a Double on the left compares as a Double, on the right exactly (case core/201).
- `packages/apex/interpreter/src/operators/value-semantics.ts`, `systemHashCode`: A Decimal hashes as the Double of its value, so 1.5 and 1.50 are one. Inside a list it hashes with its scale, as in a Set (case core/194). A Type's hash is made of its name, and Napex leaves the namespace out of a platform or namespaced one (cases types/241, namespaced/004), so those raise a Gap.
- `packages/apex/interpreter/src/operators/value-semantics.ts`, `refuseUnrecorded`: A platform object without an `equals` or `hashCode` of its own raises a Gap: some compare by content (SelectOption), others by reference (HttpRequest, exceptions), as case core/206 shows.
- `packages/apex/interpreter/src/program/classes.ts`, `enumName`: The name an enum value's hash is made of, the same in every org: `System/LoggingLevel`, `Outer$Inner`, `ns/Outer$Inner`, and `anon$Name` for an enum of a script (cases core/193, namespaced/003). The hash is Java's Objects.hash of that name and the ordinal.
- `packages/apex/interpreter/src/compile/compile-operators.ts`, `unaryCode`: Unary plus is the value itself, null too: `'a' + + s` reads `anull` (case ops/183).
- `packages/apex/interpreter/src/compile/compile-statements.ts`, `forEach.nullIsEmpty`: A loop written straight over `getSObjects` runs no round for a parent with no children; the same null in a variable throws (case soql/299).
- `packages/apex/interpreter/src/compile/compile-statements.ts`, `switchStmt`: `switch on`: the first `when` with a matching value runs, else `when else`. String values match case-sensitively and null goes to `when null` or else (cases ops/017-021). break and continue reach the enclosing loop.
- `packages/apex/interpreter/src/compile/compiled.ts`, `CUT`: What a link of a dotted chain can give besides a value. CUT: a `?.` before it met null, so the rest of the chain is null (case ops/041). NO_PARENT: a null parent record, whose fields read null (cases sobjects/019, 028).
- `packages/apex/interpreter/src/types/convert.ts`, `makeConverter`: Stored as a List, it is a List from here on.
- `packages/apex/interpreter/src/types/convert.ts`, `makeConverter`: A Date in a Datetime slot is the Datetime at its midnight, GMT (case dates/008).
- `packages/apex/interpreter/src/types/convert.ts`, `makeConverter`: An Id slot holds the 18-character Id of a text (cases sobjects/053-058).
- `packages/apex/interpreter/src/types/convert.ts`, `slotConverter`: A conversion into a slot of a written type: a query result is a List of its object, so a List slot of another SObject refuses it, even when empty (cases soql/077).
- `packages/apex/interpreter/src/calls/invocable.ts`, `narrowed`: A flow's Number is a Decimal; an input the method declares Integer or Long takes its whole part.
- `packages/apex/interpreter/src/program/dispatch.ts`, `fieldKeysOf`: The storage keys of the instance fields and properties, in the order objects hold them: the class's own, then each superclass's.
- `packages/apex/interpreter/src/calls/objects.ts`, `userFields.set`: JSON accepts computed properties in the payload without invoking a missing setter (json/029).
- `packages/apex/interpreter/src/operators/value-semantics.ts`, `numberObjectEquals`: `==` of a number and an object is false with the number on the left, without asking `equals`. With the object on the left only its own `equals(Object)` answers: an `equals(Integer)` is never asked, and a null answer is a NullPointerException. Among platform values the recorded kinds are unequal, and three whole groups with them: SObjects, enums and built-in exceptions. Every other kind is a Gap, as an Iterator is, which crashes the org when it is on the left (cases ops/184-187).
- `packages/apex/interpreter/src/operators/value-semantics.ts`, `equals`: A Datetime's equals is to the second, `==` of two to the millisecond (case dates/116).
- `packages/apex/interpreter/src/operators/value-semantics.ts`, `stringify`: The platform prints an object it is already printing as `(already output)` (objects/123).
- `packages/apex/interpreter/src/calls/places.ts`, `memberPlace`: `[SELECT Name FROM Account].Name`: a field of the query's one row (cases triggers/003, 014).
- `packages/apex/interpreter/src/calls/places.ts`, `sobjectPlace.get`: A relationship no query fetched reads as an empty list, on a record in memory and on a queried one; getSObjects refuses or reads null (cases soql/144, soql/138).
- `packages/apex/interpreter/src/operators/ops.ts`, `common`: A Decimal with a Double is Decimal arithmetic on the Double's printed digits (case ops/107).
- `packages/apex/interpreter/src/operators/ops.ts`, `looseEquals`: An Object holding something else is not equal to a Boolean, whichever it is (case ops/123).
- `packages/apex/interpreter/src/operators/ops.ts`, `looseEquals`: Objects without an equals() override compare by reference; the interpreter dispatches overrides first.
- `packages/apex/interpreter/src/operators/ops.ts`, `looseEquals`: A String is no number, record, type token or other object, even one that prints the same text (case strings/092).
- `packages/apex/interpreter/src/operators/ops.ts`, `strictEquals`: Values of different kinds behind Object operands are never exactly equal (case core/045).
- `packages/apex/interpreter/src/operators/ops.ts`, `temporalArith.ms`: Only a whole number of milliseconds: how the org rounds a fraction of one is not recorded (Gap `Datetime <op> <type> of a fraction of a millisecond`).
- `packages/apex/interpreter/src/operators/ops.ts`, `stringOrder`: Apex compares strings without case and gives spaces secondary weight (ops/103).
- `packages/apex/interpreter/src/operators/ops.ts`, `binary`: A Date compared with a Datetime is the Datetime of its midnight in GMT (case dates/071).
- `packages/apex/interpreter/src/program/registry.ts`, `accepts`: An Id value is held as its 18-character String. A deserialized Database result keeps the Id text it was given, 15 characters or an 18 with any suffix (case dml/305).
