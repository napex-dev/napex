# Native classes are declared to the runtime and checker through NativeClassDef and shared run-state keys

## Context

Every native class is written against the same contract, and several packages must agree on behaviour without importing each other.

## Decision

A class definition declares its members, copying, exception hooks, aliases and argument widening. Each engine or hook (query, search, future, email) is provided once. State shared between the interpreter and the standard library is addressed by exported run-state keys.

## Consequences

Optional members have defined meanings when absent, for example an object with native state and no `copy` cannot be copied. Type variables are not checked at run time.

## In the code

- `packages/apex/model/src/contract.ts`, `StatementHooks`: What the `System.runAs` and `as user` / `as system` statements need of the org, which the runtime may not import: the standard library registers them (cases tests/Tst_RunAs).
- `packages/org/src/records/run/run-state.ts`, `OrgRun.user`: The users of the `runAs` blocks being run, outermost first. null stands for a user without an Id (an unsaved record).
- `packages/apex/model/src/contract.ts`, `Registry.defineQueryEngine`: Runs inline SOQL (docs/explanation/design/data.md): the rows as a List of the queried SObject type, or an Integer for COUNT(). It is provided once.
- `packages/apex/model/src/contract.ts`, `Registry.defineSearchEngine`: Runs inline SOSL: the List of Lists of rows that Search.query returns. It is provided once.
- `packages/apex/model/src/contract.ts`, `JobRunnerPort`: The runtime holds no job queue: `future` hands a @future call over, and `ended` says a test method or a live org's transaction ended. It is a port the runtime is given, as the Flow runner is (`packages/project/src/run/ports.ts`), and `RuntimeOptions` requires it, so no run can queue jobs that silently never run.
- `packages/apex/model/src/contract.ts`, `Registry.defineEmailRenderer`: Renders a stored email template for a who and a what (`NativeContext.renderEmailTemplate`). It is provided once.
- `packages/apex/model/src/contract.ts`, `RenderedEmail`: The subject and bodies of a rendered email template: a text template has no HTML body (null), a Lightning one no plain body (empty).
- `packages/apex/model/src/contract.ts`, `NativeClassDef.typeParams`: Type parameters of a generic class, e.g. \["K", "V"\] for Map. An argument whose parameter type is one of them is converted to the object's type argument before the call, as Apex widens `1` to `1.0` in a List\<Double>.
- `packages/apex/model/src/contract.ts`, `NativeClassDef.aliases`: Other names the class answers to, e.g. "ApexPages.PageReference" for PageReference. A class that shares its name with an object is defined as "System.Location" with the alias "Location".
- `packages/apex/model/src/contract.ts`, `NativeClassDef.constructors`: Constructors, for `new Name<Args>(args)`. The runtime creates the object (its type carries the type arguments); the constructor fills in `native`. Collection creators (`new List<T>{a, b}`, `new Map<K, V>{k => v}`) call the no-argument constructor, then `add(x)` or `put(k, v)` per element.
- `packages/apex/model/src/contract.ts`, `NativeClassDef.superclass`: The native superclass, e.g. "Exception" for ListException. Instances are assignable to it and inherit its instance methods and its `raised` hook.
- `packages/apex/model/src/contract.ts`, `NativeClassDef.extensible`: Whether user classes may extend this class, as `class MyException extends Exception`. Such subclasses inherit its instance methods, and its constructors whenever none of their own fit the arguments.
- `packages/apex/model/src/contract.ts`, `NativeClassDef.raised`: Exception classes: fills in `native` for an exception that native code raised (an ApexException without an object), when Apex code catches it. `ctx.callStack()` is the stack where it was raised (docs/explanation/design/language.md).
- `packages/apex/model/src/contract.ts`, `NativeClassDef.copy`: Copies `self.native` for a copy of the object, as serializing it for an async job does (ProgramPort.copy). `copy` copies a nested value; it keeps shared references shared. Without it, an object with native state cannot be copied.
- `packages/apex/model/src/contract.ts`, `NativeClassDef.fields`: Public instance fields, name → Apex type (`Database.DmlOptions.optAllOrNone`). Their values live in the object's `fields`, keyed by the declared name; the constructor sets them (an unset one reads as null).
- `packages/apex/model/src/contract.ts`, `NativeClassDef.namedArgument`: Takes a named constructor argument, `new X(a = 1)`, after the constructor with no parameters; false for a name the class does not have.
- `packages/apex/model/src/contract.ts`, `NativeClassDef.staticLookup`: Static members named by data, not declared: `SObjectType.Account`. Asked after `properties`; undefined when the class has no member of that name.
- `packages/apex/model/src/contract.ts`, `NativeClassDef.memberLookup`: Instance members named by data: `SObjectType.Account.fields.Name`. Asked after `fields`; undefined when there is none.
