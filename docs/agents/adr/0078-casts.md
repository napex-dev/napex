# Casts and instanceof follow the org's conversion rules

## Context

Apex conversion between numbers, Ids, dates, collections and records has its own rules and messages.

## Decision

Widening works through any static type and narrowing only from a numeric one. Lists and Map values are covariant while Set elements and Map keys are not, generic interfaces drop their type argument, and failed casts print types as the org does.

## Consequences

`instanceof` and cast share one conformance rule and differ only where a recording shows it: texts read as Ids.

## In the code

- `packages/apex/interpreter/src/types/subtyping.ts`, `subtype`: the one rule for whether a runtime type is another as a type argument, for instanceof, casts and Type.isAssignableFrom (cases types/042, 265-272, inherit/049). Iterable, Iterator, Comparator and Database.Batchable keep no type argument at run time. A list is covariant, a List of SObject reads as a list of any SObject type, and Integer, Long, Decimal and Double widen as their values do. A Set is invariant, and so is a Map key; a Map value is covariant. Id and String are each other as list elements and Map values.
- `packages/apex/interpreter/src/types/typing.ts`, `cast`: `(T) v`. Numbers widen through any static type; they narrow only when the operand's static type is numeric, else the cast fails like any other (cases ops/006-011, 025-027).
- `packages/apex/interpreter/src/types/typing.ts`, `cast`: A query result cast to one object is its one row, as in an assignment (case soql/156).
- `packages/apex/interpreter/src/types/typing.ts`, `cast`: A Date held in an Object casts to the Datetime of its midnight in GMT; the other way fails (case dates/008).
- `packages/apex/interpreter/src/types/typing.ts`, `formatRuntimeType`: The runtime type in a failed cast's message: an Object type argument prints as ANY (types/037, 038).
- `packages/apex/interpreter/src/types/typing.ts`, `formatCastTarget`: The type named in a failed cast's message; Database.Batchable is named without its type argument (batchable/100).
- `packages/apex/interpreter/src/types/cast-names.ts`, `platformName`: a failed cast names a platform class, of the value or the target, however it is written and in type arguments too, as a recording prints it (cases types/276-279). A class no recording prints is a Gap: `the message of a failed cast that names <class>`, so a class added later, a managed package's class and a Visualforce component are Gaps until one is recorded. Sobjects and user classes stay bare, and `Domain` and `Site` take `System.` only where it is written.
- `packages/apex/interpreter/src/types/recorded-cast-names.ts`, `RECORDED_CAST_NAMES`: generated from the recordings by `scripts/build-cast-names.ts`, so the list is not kept by hand; `packages/conformance/src/cast-names.test.ts` fails when the two differ.
- `packages/apex/interpreter/src/types/cast-names.ts`, `platformName`: a cast to a class of static methods only, such as `System.Limits`, is the same Gap: the org prints `common.apex.runtime.impl.ObjectMethods$StaticMethodsApexObjectType@` and a hash that differs on every run (case types/280, a known gap). Written without `System.` such a class is no type at all.
- `packages/apex/interpreter/src/types/typing.ts`, `conforms`: Whether `(T) v` succeeds, which is also `v instanceof T`. An Integer is a Long, Decimal and Double; a Decimal is a Double and back. Lists and Map values are covariant, Set elements and Map keys are not (cases ops/014, 015, 025).
- `packages/apex/interpreter/src/types/typing.ts`, `conforms`: An Id is a String too, and a text in an Id's shape is an Id too (cases dml/002, types/242).
- `packages/apex/model/src/values.ts`, `idValue`: An Id is a String value marked `id`, not a tag of its own, so code that reads text needs no second case. The mark follows what the org converts: an Id slot sets it, a String slot and a `(String)` cast drop it, an Object keeps it (cases types/242, 245).
- `packages/apex/interpreter/src/types/convert.ts`, `asElement`: `add`, `put` and an indexed assignment into a collection of Ids keep a text a text, where an initializer makes it an Id (cases types/244, 246).
- `packages/apex/interpreter/src/compile/compile-names.ts`, `readingId`: an element, `get`, `remove` and a ternary of static type Id answer an Id whatever is held (cases types/242, 244, 246).
- `packages/apex/interpreter/src/compile/compile-names.ts`, `conditionalCode`: a ternary is of its first branch's type, the second's after a `null`: an Id one reads the text taken as an Id and refuses '' too, a String one drops an Id's mark (case types/261).
- `packages/apex/model/src/ids.ts`, `toId`: a field takes a text that is no Id by `put` and JSON.deserialize, and the value is then an Id that variables, casts and collections pass on unchecked (cases types/262, 263). Comparing it with a text reads both as Ids, except that assertEquals passes equal texts (case types/262).
- `packages/apex/values/src/collections/collections.ts`, `asString`: a Map's keys and `values()` show their Ids as Strings, and `get` shows what was put (cases types/244, 246, 247).
- `packages/apex/model/src/sobjects.ts`, `typedByField`: a record's Id and reference fields hold Ids and its String fields do not, whatever was written (cases types/243, 247). A custom metadata relationship to an entity or field definition holds a String (case types/249).
- `packages/apex/interpreter/src/program/registry.ts`, `answeringId`: a native method or property that returns `Id` answers an Id, unless its signature says `answersString` (cases types/245, 249, tests/Tst_IdRuntimeTypes). `executeBatch`, `getEntityId`, `getInstanceId` and `SendEmailError.getTargetObjectId` answer Strings.
- `packages/apex/classes/src/database/database-result-types.ts`, `idList`: `getMergedRecordIds` and `getUpdatedRelatedIds` are `List<String>` to the compiler too, and pick `f(List<String>)` (case types/255).
- `packages/flow/src/running/frame.ts`, `handedOut`: a flow's String variables hand out Strings, and `Invocable.Action` refuses an Id for one, as for an Apex action's String input (case types/248).
- `packages/apex/classes/src/flows/invocable-action.ts`, `listInput`: an Apex action's `List<Id>` and `List<String>` inputs hold Strings, a text kept as written; a `List<Object>` fails the action (case types/258). A text that is no Id for a `List<Id>` is a Gap: the org answers with an internal error.
- `packages/apex/interpreter/src/types/typing.ts`, `conforms`: A List\<SObject> built by new, add or addAll casts to a list of any SObject type (types/031-038).
- `packages/apex/interpreter/src/types/typing.ts`, `conforms`: A List\<String> is a List\<Id> and stays the same list with the elements it holds, and so a Map of Strings to one of Ids. A text that is no Id fails instanceof, and a cast of an expression declared a List or Map of Strings; a cast from Object succeeds (cases types/150, 151, 272).
- `packages/apex/interpreter/src/types/typing.ts`, `instanceOf`: a Map of Strings is an instance of a Map of Ids whatever key type is named, though the cast is refused (cases types/267, 272).
- `packages/apex/interpreter/src/types/typing.ts`, `iteratorClassName`: a failed cast names an iterator by its Java class (case types/266).
- `packages/apex/interpreter/src/types/typing.ts`, `javaName`: the Java name the org gives a set iterator's element. Only recorded types have one; a packaged object or another system class raises a Gap (cases types/266, 273).
- `packages/apex/interpreter/src/compile/compile-names.ts`, `readingId`: a number read from a list seen as one of a wider type is of that type, and adding another number type to a List of Integers or Longs is a store exception (case types/270). `[i]`, `get`, `remove`, `next`, a map's values and a for loop all give it (case types/274).
- `packages/apex/type-checker/src/types/typing.ts`, `genericFits`: the compiler is stricter than the run: Iterator and Comparator are invariant and Iterable covariant. It reports an instanceof between generic types that is always true or false, with exceptions for a List of SObjects (cases compile/169-171).
- The same function decides where a collection is taken: a Set, an Iterator and the keys of a Map take the same type only; a List, an Iterable and the values of a Map take what fits. Only a List also takes SObject elements where one record type is wanted (case compile/305, hunt `collection-types`).
- `packages/apex/interpreter/src/types/typing.ts`, `classLiteralType`: The type a class literal `T.class` denotes. `Flow.Interview.<Name>.class` of a name the project has no flow of compiles and denotes `Flow.Interview` (case types/045).
- `packages/apex/interpreter/src/operators/ops.ts`, `coerce`: Converts a value for storage in a variable of the declared type. A Double reaches a Decimal only at run time, as the Number fields of a delivered platform event do (event-bus.ts): it becomes the Decimal of its printed digits, as a cast makes it.
- `packages/apex/interpreter/src/operators/ops.ts`, `widenCast`: A cast that always succeeds, even through Object: Integer to Long, Decimal or Double, Long to Decimal or Double, and Decimal to and from Double (cases ops/008, 025, 026). A Double becomes the Decimal of its printed digits.
- `packages/apex/interpreter/src/operators/ops.ts`, `narrowCast`: A narrowing cast, allowed only when the operand's static type is numeric (cases ops/010, 027): Java's conversions, truncating toward zero and keeping the low bits, as `(Integer) 3000000000L` is -1294967296.
- `packages/apex/model/src/values.ts`, `wholeOfDouble`: Java saturates a Double cast to int or long and makes NaN 0; `Math.round` of a Double goes through the same long (case numbers/239).
- `packages/apex/interpreter/src/compile/compile-operators.ts`, `textSideOf`: `==` and `!=` read a text as an Id only where one side is declared Id and the other String; a boxed Id or a boxed text is just unequal (cases types/251, 252).
- `packages/apex/interpreter/src/compile/compile-operators.ts`, `comparison`: a null Id refuses a String variable that is no Id but not a literal, and beside `null` nothing is read (cases types/263, 264).
- `packages/apex/interpreter/src/compile/compile-calls.ts`, `valueCall`: `equals` of a receiver declared Id reads its argument as an Id; through an Object, and `System.equals`, it does not (case types/251).
- `packages/apex/interpreter/src/compile/compile-operators.ts`, `readTextsAsIds`: `==` of operands declared `List<Id>` and `List<String>`, or maps with those values, in that order, refuses a text that is no Id, the empty one aside, whatever the sizes. It still compares the texts as written. Through an Object, `equals` and the other order do not look (cases types/251, 254, 257, 260).
- `packages/apex/values/src/collections/collections.ts`, `equals`: a Set of Ids reads the texts of a set of its size as Ids, the empty one too, through an Object as well. A map of Ids never equals a map of Strings that has entries (cases types/256, 257).
- `packages/apex/values/src/collections/collections.ts`, `contains`: a List searches for a text as written, so a `List<Id>` does not find the 15-character form; a Set and a Map read it as an Id (case types/254).
