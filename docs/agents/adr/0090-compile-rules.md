# Org compile rules are reproduced as recorded, including their exceptions

## Context

The org refuses some declarations, DML, field writes, constructors and queries at compile time and others only at run time.

## Decision

The checker follows the recorded behaviour, including cases that differ between anonymous Apex, classes and tests.

## Consequences

Apparent inconsistencies in these checks are intentional and cite their conformance cases.

## In the code

- `packages/apex/type-checker/src/classes/declarations.ts`, `checkClass`: Observed: script classes (objects/008, 016, types/010); no inner class in org code declares statics.
- `packages/apex/type-checker/src/classes/declarations.ts`, `checkOverrides.overridden`: An abstract method with no access modifier is not visible to a subclass: its method is a new one (inherit/043; public and protected ones need `override`, inherit/044, 045).
- `packages/apex/type-checker/src/classes/declarations.ts`, `implementsParams`: inherit/037, 040, 041, 050-055. A method implements an interface method when each of its parameter types accepts the interface's: the same type, a wider one (`Object`; `SObject` for an object type), or the same collection with accepting arguments. A List also takes a narrower element (`List<Account>` implements `List<SObject>`); a Map, a Set and a single value do not.
- `packages/apex/type-checker/src/classes/declarations.ts`, `qualifiedSignature`: inherit/038, 039. The error prints a Schema type with its namespace, as written or not: `Map<Schema.SObjectField,Object>`.
- `packages/apex/type-checker/src/database/dml.ts`, `checkEventPublish`: `EventBus.publish(record)` of a record that is no platform event does not compile (case events/005). Only an object with a key prefix other than a custom event's `e0x` counts, unless the schema lists it as a standard platform event (FlowOrchestrationEvent: a ReplayId and an EventUuid, no Id; case dml/264): which other types are events is not known.
- `packages/apex/type-checker/src/database/dml.ts`, `checkUpsertField`: `Database.upsert(records, Obj.Field, ...)` matches on a field the org indexes: an external Id, or a standard field such as Id and the Name of a custom object. Any other field does not compile (cases dml/136, 137).
- `packages/apex/type-checker/src/walk/expressions.ts`, `nameType`: In static code an inherited member yields to a system class of the same name (inherit/046).
- `packages/apex/type-checker/src/walk/expressions.ts`, `nameType`: Script methods and classes do not see the script's top-level variables at runtime; the checker leaves them alone.
- `packages/apex/type-checker/src/walk/expressions.ts`, `targetOf.outerName`: A static field or property hides an inner type of the same name (tests/Tst_StaticShadowsType).
- `packages/apex/type-checker/src/walk/expressions.ts`, `staticMember`: `Cls.name`: a static member of exactly this class (inherit/028), an enum constant, or an inner type.
- `packages/apex/type-checker/src/walk/expressions.ts`, `newExpr.args`: `new Contact(LastName = 'x')`: SObject field names are not variables; only the values are checked.
- `packages/apex/type-checker/src/walk/expressions.ts`, `newExpr.listed`: Outside the Fakes, a constructor is the package's: one its API does not list is out of reach, as in the org.
- `packages/apex/type-checker/src/walk/expressions.ts`, `writeable`: A custom metadata record's fields compile as writeable; the org refuses at run time (case metadata/007).
- `packages/apex/type-checker/src/walk/expressions.ts`, `writeable`: A change event's ChangeEventHeader compiles in a class; the org refuses at run time, a test's constructor excepted (cases events/012, tests/Tst_ChangeEventHeader).
- `packages/apex/type-checker/src/walk/expressions.ts`, `binary.text`: A Decimal or a String does not compare with a Boolean; through an Object it does (cases ops/121-123).
- `packages/apex/type-checker/src/walk/expressions.ts`, `binary.loose`: core/025, types/016, types/028 An Object operand compiles with a primitive on the other side (core/045).
- `packages/apex/type-checker/src/walk/operands.ts`, `TEMPORALS`: A Date or a Time takes an Integer or a Long, and a Datetime an Integer, a Decimal or a Double but no Long, though `ts += 1L` alone differs from `tm -= 1L`. A String behind `-` gets the message for numbers (cases compile/221, 224).
- `packages/apex/type-checker/src/walk/operands.ts`, `compoundAssign`: A field that is not writeable reports the arithmetic first (`IsDeleted += 1`), where `IsDeleted++` reports the field (cases compile/222, 226).
- `packages/apex/type-checker/src/database/filters.ts`, `columnClass`: What a condition may filter follows the field's type: a text area longer than 255 characters and a base64 field none, an address only by distance, a number, date, time or boolean no LIKE (case compile/300).
- `packages/apex/type-checker/src/database/filters.ts`, `boundType`: A bound variable is judged only where its type is declared or written. A type Napex infers from a native call may be wrong, and a wrong refusal stops valid code.
- `packages/apex/type-checker/src/database/query-rules.ts`, `queryRuleProblem`: A query reports one problem, as the org does. Inside AND, OR and NOT the org's column of a condition is one further on.
- `packages/apex/type-checker/src/database/dml.ts`, `refuseOperation`: Which operations an object refuses is no describe flag (AccountHistory takes insert, User no upsert), so it is recorded from a scratch org for every standard object (`scripts/build-dml-refusals.ts`).
- `packages/apex/type-checker/src/database/results.ts`, `soqlAssignment`: A query's type is judged where it is assigned, iterated over or written in a DML statement. Elsewhere it stays unknown, so member calls and operators on a query are not refused.
- `packages/apex/type-checker/src/database/soql-columns.ts`, `lookupObject`: A name pointing lookup takes Name's fields, with one target or several, save one to PermissionSet. A lookup with several targets that is not name pointing takes the fields of one of them, and which one is not in the schema (Folder for EmailTemplate.Folder, User for GroupMember.UserOrGroup, Contact for ListEmailIndividualRecipient.Recipient), so the checker says nothing about a path through it (case compile/303).
- `packages/apex/type-checker/src/database/soql.ts`, `field`: A field the code being checked can see: a schema that marks fields hidden (`OrgSchema.hidesFields`) hides them from anonymous Apex, never from a class (docs/explanation/design/language.md).
- `packages/apex/type-checker/src/walk/statements.ts`, `locals`: Top-level script locals are fields of the anonymous block (types/011, 029).
- `packages/apex/type-checker/src/types/typing.ts`, `isInvalidType`: `Flow.Interview.<Name>` names a flow of the project, so a name it has no flow of is invalid (a Draft or Obsolete flow counts, case core/044).
- `packages/apex/parser/src/map/reserved-names.ts`, `parsedAroundReserved`: a reserved word the grammar rejects as a name is swapped for a placeholder and the source parsed again, so the mapper sees where it was declared and words the refusal as the org does; if the placeholder is not a declared name, the first parse's error stands (cases compile/128 to 135, 151).
- `packages/apex/parser/src/map/reserved-names.ts`, `reservedRefusal`: the org words one refusal differently by word and place (a local, an enum constant, a generic or array type), and a word and place with no recording raises a Gap (Gap `the reserved word`). Anonymous Apex and triggers are refused in the same words (cases core/216 to 221, compile/160).
- `packages/apex/parser/src/map/array-creator.ts`, `readArrayCreators`: the grammar takes one `[]` after a created type, so the further ones are hidden tokens, which keeps every line and column. The org takes `new T[][]{}` but no size before a second `[]`, and no generic type before two (cases compile/263 to 266). The error names what the grammar expects after the innermost enclosing expression, and a position with no recording raises a Gap (Gap `a sized array of arrays in this position`). Anonymous Apex and triggers word these syntax errors differently (in anonymous Apex most are `Unexpected token` at an earlier name), so there each of them raises a Gap (Gap `an array of arrays refused in`).
- `packages/apex/parser/src/map/collection-receiver.ts`, `nameCollectionReceivers`: `List.x(` and `Map.x(` are relexed as names, since the grammar reads List and Map only as types and the org reports the call as a semantic error.
- `packages/apex/type-checker/src/classes/problem-order.ts`, `rankOf`: The org does not report the earliest line: declarations come first, then each inner class, then accessors, then instance field values, then the rest.
- `packages/apex/type-checker/src/types/narrowing.ts`, `declaredByUser`: These refusals apply only to a value whose type the code wrote out, since a native result typed SObject may be narrower in the org (`Database.query`, `clone`). A call of a method the code declares counts as written. A returned value is held to the same rule as an assigned one, in the words `Illegal conversion` (cases compile/200-208).
- `packages/apex/type-checker/src/walk/first-values.ts`, `refusedFirstValue`: A value between the braces of a collection or an array is held to more than an assigned one (an `SObject` into a `List<Account>` does not compile), and a query is typed by what the collection holds (cases compile/230-239, 244). The org also refuses a native result there typed `Object`, `SObject` or a list of them, and `new Account().clone()` and `Schema.SObjectType.Account` into a simple type; those compile here, as `declaredByUser` leaves a native result alone for an assignment (case compile/243). A native class that is wanted or given is refused only for a value the code wrote out, and another native class is refused only where the wanted one has a constructor, since nothing marks which native classes are interfaces (case compile/245).
- `packages/apex/interpreter/src/index.ts`, `compileError`: A deploy gives a class's compile problem with no leading line break, anonymous Apex with one (case compile/253).
