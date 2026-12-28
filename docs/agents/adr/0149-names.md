# Names, including a script's own variables, resolve in Apex's order of shadowing and lifetime

## Context

One written name can denote a local, a member, a user class, a platform class, an SObject, a label or a package type. Anonymous Apex and triggers let their methods and dynamic SOQL see top-level locals.

## Decision

The nearest declaring class decides, locals and fields shadow class names, static members shadow inner types, and a package's own names are tried first. Qualified names keep a platform type apart from a source class of the same name. Script methods read variables as they are when the method runs. A later declaration reuses the slot of an ended one, and a for-each variable is null after its loop.

## Consequences

Changing the order of these lookups changes which code runs. Slot allocation is observable behaviour and cannot be optimised freely.

## In the code

- `packages/apex/interpreter/src/run/run.ts`, `Run.scriptFrame`: The anonymous script's or trigger's own code and variables, which its methods see (case dml/092).
- `packages/apex/interpreter/src/program/accepts.ts`, `acceptsNative`: A parameter written `Location` is the class; the object of that name is `Schema.Location` (case types/194).
- `packages/apex/interpreter/src/program/accepts.ts`, `acceptsNative`: A package's code names its own objects bare (`Log__c`); the value is the object the org names `ns__Log__c`.
- `packages/apex/interpreter/src/compile/bodies.ts`, `scriptBody`: An anonymous script's or trigger's top-level statements, whose variables are the script's own, seen by its methods (case dml/092).
- `packages/apex/interpreter/src/program/classes.ts`, `lookupClass`: Resolves a type name as seen from code in `from`: enclosing classes and their inner types (inherited ones included), then script, then loaded classes.
- `packages/apex/interpreter/src/program/classes.ts`, `lookupClass`: From no class: a script, or the platform asking for a class by a name it was given, which only this run's classes answer.
- `packages/apex/interpreter/src/program/classes.ts`, `lookupClass`: The runtime has no lookup of its own: its `World` asks the checker's `ClassTable` and keeps the answers, so a name cannot mean one class to the checker and another to the run.
- `packages/apex/interpreter/src/program/classes.ts`, `madeFromSource`: Whether an object was made from a source class. A native object whose class shares a name with a source class (`System.Request`) was not.
- `packages/apex/interpreter/src/compile/compile-statements.ts`, `localVar.vars`: A variable is in scope from its own declaration on: its initializer does not see it (`String json = JSON.serialize(x)`).
- `packages/apex/interpreter/src/compile/compile-statements.ts`, `forEach`: After the loop dynamic SOQL binds its variable as null (case soql/249).
- `packages/apex/interpreter/src/program/scope.ts`, `Names.declare`: A later declaration of a name takes the slot of an earlier one that has ended, so the slot holds what the latest block that ran left: dynamic SOQL binds it (case soql/249).
- `packages/apex/interpreter/src/program/scope.ts`, `Names.bound`: The value of a local as dynamic SOQL sees it: one in scope, else one of a block that has ended. Undefined for none, or one whose declaration has not run.
- `packages/apex/interpreter/src/calls/invocable.ts`, `invocableOf.dotted`: A flow names a package's class `ns__Class`; the project holds it as `ns.Class`.
- `packages/apex/interpreter/src/calls/members.ts`, `staticAccess`: A static member of exactly this class: static fields are not reachable through a subclass name (case inherit/028).
- `packages/apex/interpreter/src/program/names.ts`, `memberNamed`: The nearest class that declares the name decides, whether the member is an instance or a static one: a subclass's static hides the inherited instance field (case inherit/058).
- `packages/apex/interpreter/src/program/names.ts`, `memberNamed`: In static code an inherited static member yields to a system class of the same name (inherit/046).
- `packages/apex/type-checker/src/walk/expressions.ts`, `nameType`: Static code and nested classes see no instance field, so a name that is also a type is the type there; instance code reads the field, even where that does not compile (case compile/119).
- `packages/apex/type-checker/src/walk/expressions.ts`, `forwardReference`: A field's initializer sees the field itself, so `LoggingLevel loggingLevel = LoggingLevel.WARN` does not compile (case compile/119).
- `packages/apex/interpreter/src/program/names.ts`, `scriptVariable`: A script's own variable, as its methods see it: once its declaration has run (case dml/092).
- `packages/apex/interpreter/src/program/names.ts`, `shadowedByStatic`: Whether `Outer.name` is a static field or property of the class `Outer`, which hides an inner type of that name.
- `packages/apex/interpreter/src/program/names.ts`, `leftOfDot`: The left side of a dot that reads a member. Locals and fields shadow class names, as in Apex.
- `packages/apex/interpreter/src/program/names.ts`, `leftOfDot`: A static field or property shadows an inner type of the same name: `SOQL.Filter.with(...)`.
- `packages/apex/interpreter/src/program/names.ts`, `labelValue`: `Label.ns.X` is a package's label only when the project has labels of the namespace; else `.X` is a member of the label.
- `packages/apex/interpreter/src/program/names.ts`, `labelValue.text`: The checker rejects unknown labels; an unchecked run reads null.
- `packages/apex/interpreter/src/calls/object-statics.ts`, `objectStaticCall`: `Name.method(args)` where `Name` is an object of the schema and no class: `getSObjectType()` of any object, with or without `Schema.` (case sobjects/131); the custom metadata statics of the standard library's hidden class, given the type's name; a custom setting's the same way.
- `packages/apex/interpreter/src/types/specificity.ts`, `subtypes`: A package's code names its own object bare (`Log__c`), its static type is the org's `ns__Log__c`.
- `packages/apex/type-checker/src/types/static-type.ts`, `StaticType`: A record type holds its describe and a user class its declaration, so a user class of an object's name (`Schema.User` over a shadowing `User`) is not taken for it.
- `packages/apex/interpreter/src/types/subtyping.ts`, `subtype`: A user class never is an SObject, so a name that is both a class and an object (Nebula's LoggerSObjectProxy.AuthSession) is the object here.
- `packages/apex/interpreter/src/types/typing.ts`, `requireType`: A declared type must be one the runtime knows: an unknown name may be an SObject or platform class, or invalid; only the schema can tell (types/005).
- `packages/apex/interpreter/src/types/typing.ts`, `apexType.shadowed`: `System.Request` next to a source class `Request`: the qualified name keeps the two types apart.
- `packages/apex/interpreter/src/types/typing.ts`, `apexType.spaced`: A class of the Approval or Database namespace keeps it in its name: `Approval.LockResult.class.getName()` (case dml/245).
- `packages/apex/interpreter/src/program/registry.ts`, `NativeRegistry.hidesObject`: Whether a bare name written in code is a class's and never the object's of that name: `Location` is System.Location, the object is `Schema.Location` (case types/194).
