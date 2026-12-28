# A package's code sees its own names bare and first

## Context

Metadata of a namespaced package lives under its prefix while the package's code writes the names bare.

## Decision

Classes, labels, fields and components resolve from the caller's namespace first, then the project's, then a single library's. Script classes shadow loaded ones, and Apex classes under a stub's name extend the stub.

## Consequences

Every lookup needs to know which code is asking.

## In the code

- `packages/apex/model/src/namespaces.ts`, `meantByBareName`: Of the components of one bare name, the one that name means to code of the namespace `caller`: that namespace's own, else the project's, else the one library's (case metadata/015 reads a package's record by its bare name from outside). null where only several libraries have the name, which nothing settles; `namespaceOf` answers null for the project's.
- `packages/apex/model/src/sobject-schema.ts`, `SObjectDescribe.ownNamespace`: The namespace of the project's own package (`namespace` in sfdx-project.json): its members are named bare, and its code may write them with this prefix too (`own__Name__c`).
- `packages/apex/model/src/sobject-schema.ts`, `FieldSet.namespace`: The namespace of the library whose source holds it: another set than the project's of its name.
- `packages/apex/model/src/sobjects.ts`, `withAliases`: Adds the other names a custom member answers to, each only where no member has it already: without its package's prefix (`RetryAttempts__c` for `btcdev__RetryAttempts__c`: a package's code names its members bare), and with the object's own namespace (`own__Name__c` for `Name__c`).
- `packages/apex/type-checker/src/references/labels.ts`, `writtenLabel`: Whether some label of the namespace exists: `Label.ns.X` is a package's label only then, so `Label.X.y` stays a member of the label.
- `packages/apex/type-checker/src/references/labels.ts`, `labelType`: The platform ships more Site labels than the project knows the values of; the runtime names the one it lacks.
- `packages/apex/type-checker/src/classes/classes.ts`, `UserClass.stub`: The package stub this class is a fake for: set when the class is Apex under a managed package's namespace with the stub's qualified name (docs/explanation/design/project.md). The class then extends the stub implicitly, so methods it does not declare fall back to the stub's.
- `packages/apex/type-checker/src/classes/classes.ts`, `UserClass.apiVersion`: The `apiVersion` of the class's `-meta.xml` (or the project's `sourceApiVersion`); undefined when unknown, then the current version applies. Inner classes carry their outer class's.
- `packages/apex/type-checker/src/classes/classes.ts`, `UserClass.namespace`: The namespace of the package this class is installed from; set on the outer class only. Its code sees the package's own classes before the project's and other packages' of the same name.
- `packages/apex/type-checker/src/classes/classes.ts`, `buildClass.native`: A fake of a package stub: a class under a namespace ("nebula.logger") that has no `extends` and whose qualified name is a native class's. `nativeName` gives that name as Apex prints it ("Nebula.Logger"), or undefined. It is set as the class is built, since a built class is never written.
- `packages/apex/type-checker/src/classes/classes.ts`, `ClassTable`: Type-name resolution over the user classes of one run: classes declared in an anonymous script shadow loaded ones. Lookups never throw; a name that resolves to nothing is undefined.
- `packages/apex/type-checker/src/classes/classes.ts`, `ClassTable.lookup`: A type name as seen from code in `from`: enclosing classes and their inner types (inherited ones included), then script, then loaded classes.
- `packages/apex/type-checker/src/classes/classes.ts`, `ClassTable.lookup.ns`: A package's own class of the name and the plain name both decide what the name means from here.
- `packages/apex/type-checker/src/classes/classes.ts`, `loadedClass`: A class of `loaded` by name, as seen from code in `from`: a package's own class of that name first (`lib.Name`), then the plain name, which the project's class of it holds when both have one. Outside a package only the plain name is seen, so `lib.Name` is the way in.
- `packages/apex/type-checker/src/references/labels.ts`, `labelKey`: The key of a custom label as seen from code in `from`: a package's own label of the name (`lib.Name`) when it has one, else the name as written.
