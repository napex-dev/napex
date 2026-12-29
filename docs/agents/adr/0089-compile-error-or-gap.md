# A missing native member is a compile error only when the registry is known to be complete

## Context

A name the registry lacks may not exist in Apex, or may simply not be built yet.

## Decision

It is a compile error only when a definition lists what is complete (exact constructors, documented methods, getters, absent or removed statics). Otherwise it is a Gap, and `napex gaps` counts it. Uses the checker cannot type are counted as unresolved.

## Consequences

Adding such a list changes unbuilt members from Gaps to compile errors, so it must be complete.

## In the code

- `packages/apex/model/src/contract.ts`, `NativeClassDef.exactConstructors`: The constructors listed are all the class has: `new` with any other arguments is a compile error, as in the org. Without it an unlisted constructor is a gap (not implemented).
- `packages/apex/model/src/contract.ts`, `NativeClassDef.removedStatics`: Static methods the platform removed after an API version, by name: `{ getSalesforceBaseUrl: 58 }`. Calling one is a compile error.
- `packages/apex/model/src/contract.ts`, `NativeSignature.removed`: the last API version that has this one overload, where the others of the name stay (`Cache.Org.get` of a List of keys; case compile/278). A later class gets the same compile error as `removedStatics`; an earlier one compiles, and running it is a gap.
- `packages/apex/model/src/contract.ts`, `NativeClassDef.absentStatics`: Static methods the platform does not have at all, by name (`System.isFinalizer`): calling one is a compile error. Methods merely not implemented here stay out of this list.
- `packages/apex/model/src/contract.ts`, `NativeClassDef.documentedMethods`: Every method name Apex documents for the class. Present means an instance call of a name neither listed nor built is a compile error; without it, it is a gap.
- `packages/apex/model/src/contract.ts`, `NativeClassDef.getters`: Every read-only property of an instance, by name: `location.latitude`. The checker takes the list as complete: assigning one is the compile error "Variable is not visible", reading another name "Variable does not exist" (cases sobjects/185, 186).
- `packages/apex/model/src/contract.ts`, `NativeClassDef.noInequality`: Instances cannot be compared with `<`, `<=`, `>` or `>=`: a compile error.
- `packages/apex/model/src/contract.ts`, `NativeClassDef.readOnlyFields`: Names of `fields` that Apex code may read but not assign: assigning one is the compile error "Variable is not visible".
- `packages/apex/model/src/contract.ts`, `NativeProperty.set`: Present on a property Apex code may assign (`RestContext.request = req`); without it, assigning is a gap.
- `packages/apex/type-checker/src/checker.ts`, `NativeTypeInfo.removedStatics`: Removed static methods, lowercase name → the last API version that had them.
- `packages/apex/type-checker/src/checker.ts`, `NativeTypeInfo.documentedMethods`: Every method name Apex documents for the class, lowercase. Present means another name is a compile error, unless it is built.
- `packages/apex/type-checker/src/checker.ts`, `NativeTypeInfo.getters`: Read-only instance properties, by lowercase name. Present means another name is a compile error.
- `packages/apex/type-checker/src/references/missing-members.ts`, `lacking`: The member as a user would search for it; the number of arguments is named only when the name itself is known.
- `packages/apex/type-checker/src/references/missing-members.ts`, `noteNativeCall`: Judges `target.name(args)` by the rules the runtime dispatches with. Calls on user classes are not native uses.
- `packages/apex/type-checker/src/references/missing-members.ts`, `noteNativeCall.native`: The org has no such method either: the compile error, not a gap.
- `packages/apex/type-checker/src/references/missing-members.ts`, `staticVerdict`: The org has no such method either: a compile error, not a gap.
- `packages/apex/type-checker/src/references/missing-members.ts`, `instanceVerdict`: `record.Field.addError(...)` marks the record; the field's own type has no such method.
- `packages/apex/type-checker/src/references/missing-members.ts`, `instanceVerdict.lineage`: An Id is held as a String at run time, and has its methods.
- `packages/apex/type-checker/src/references/missing-members.ts`, `instanceVerdict`: An interface: the class that implements it has the method.
- `packages/apex/type-checker/src/references/missing-members.ts`, `foreignVerdict`: A custom object whose source does not say it is a setting: the definition may be a package's that the project does not hold.
- `packages/apex/type-checker/src/references/missing-members.ts`, `foreignVerdict`: Those statics take the object's name first.
- `packages/apex/type-checker/src/references/missing-members.ts`, `foreignVerdict`: A label is a String, whether or not the project has its source.
- `packages/apex/type-checker/src/references/missing-members.ts`, `foreignVerdict.parts`: `Account.SObjectType.getDescribe()`, `System.LoggingLevel.ERROR.name()`: a member of something known, whose type the checker does not tell.
- `packages/apex/type-checker/src/references/missing-members.ts`, `noteNativeMember`: Where the class lists its properties, a name it lacks is the compile error, not a gap.
- `packages/apex/type-checker/src/references/missing-members.ts`, `isObjectToo`: `Site`, `Domain`: a class and an object of one name, so a variable of it may hold a record (case tests/Tst_SiteRows).
- `packages/apex/type-checker/src/references/missing-members.ts`, `staticMemberVerdict`: `Schema.Account`, `System.Label`: a name in a namespace that is a native class too. A member of `Label` read without a call is a custom label, so the class lacks none.
- `packages/apex/type-checker/src/walk/unknown-names.ts`, `unknownQualifier`: A single unknown name before a dot that is written as a type (a capital first, or `__c`) is a compile error, as in the org, and is also noted in `missingNames`: `napex check` lists it as a missing class or object, since the project may not hold it.
- `packages/apex/type-checker/src/walk/unknown-names.ts`, `isNamespace`: `ApexPages`, `Metadata` and every other platform namespace before a field is an unknown variable, also when a class has its name; an object with that name (`Site`) wins (case compile/304).
- `packages/apex/type-checker/src/references/missing-members.ts`, `ofPlatform`: Whether an unknown name can be the platform's: a custom name, or one the org is known not to have, is the project's to supply (`napex check`).
- `packages/apex/type-checker/src/references/missing-members.ts`, `noteNativeNew`: The registry lists every constructor the org has: another one is a compile error.
- `packages/apex/type-checker/src/references/unknown-methods.ts`, `lacksMethod`: True when the class lists its documented method names and `call`'s name is neither one of them nor built. Only the name counts: the docs lack some overloads (`List.sort(Comparator)`).
- `packages/apex/type-checker/src/references/unknown-methods.ts`, `lacksMethod`: `record.Field.addError(...)` marks the record; the field's own type has no such method. On another String the org refuses it with words of its own ("addError must be invoked on..."), which nothing here reports.
- `packages/apex/type-checker/src/types/overload-rules.ts`, `ruleName`: A user class is never the platform type or SObject of its name.
- `packages/apex/type-checker/src/types/static-type.ts`, `bareName`: A native type is one type with or without its namespace: `Schema.SObjectType` is `SObjectType` (inherit/036).

