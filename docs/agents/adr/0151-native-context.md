# NativeContext is the only view native code has of a run

## Context

Native methods need dispatch, state, triggers, async jobs and stubs, all of which the runtime owns.

## Decision

Native code reaches them through NativeContext, which applies Apex semantics such as equals, hashCode, user overrides, caller sharing and API version, and serialization-like copies.

## Consequences

Native classes must use these instead of JavaScript equivalents. State from runState lasts one run and is carried from @TestSetup only when `carry` is given.

## In the code

- `packages/apex/model/src/contract.ts`, `NativeConstructor`: Parameter types as in NativeSignature. A type variable (`T`, `K`, `V`) accepts any value at runtime; generic arguments are not checked at runtime (`List<T>` accepts any List).
- `packages/apex/model/src/contract.ts`, `NativeContext.equals`: Apex `==` semantics: Strings compare case-insensitively, numbers by value, objects through their `equals()`.
- `packages/apex/model/src/contract.ts`, `NativeContext.call`: Calls an instance method on an object with virtual dispatch, so native code reaches user overrides (compareTo, execute, ...).
- `packages/apex/model/src/contract.ts`, `NativeContext.hashCode`: Apex `hashCode()`: user overrides, then the native class's `hashCode`, then identity for objects; primitives hash by value.
- `packages/apex/model/src/contract.ts`, `NativeContext.newInstance`: `type.newInstance()`: refuses what the org refuses to make without arguments.
- `packages/apex/model/src/contract.ts`, `NativeContext.runState`: State that lasts for one run (one anonymous script or one test method), shared by every call: created by `init` on first use. An org run lives here, under one key (`orgRun`, docs/explanation/design/data.md). `carry` copies the state a test class's @TestSetup left for each of its test methods; without it, each method starts with fresh state (docs/explanation/design/tests.md).
- `packages/apex/model/src/contract.ts`, `NativeContext.runningLive`: Whether this is a transaction of a live org (a component preview, docs/explanation/design/preview.md): a call from a component when no job is running, else a job it queued.
- `packages/apex/model/src/contract.ts`, `ProgramPort.idCounters`: A live org's Id counters, which no transaction's rollback rewinds; undefined in any other run.
- `packages/apex/model/src/contract.ts`, `ProgramPort.adopt`: A value another transaction of a live org made, as this run's own: enum constants and objects rebound to its classes. `types` gets the names of the types it holds. A value that cannot be held is a Gap.
- `packages/apex/model/src/contract.ts`, `NativeContext.callerApiVersion`: The API version of the class whose code made this call; undefined for the anonymous script, a trigger, and a class whose version is not known.
- `packages/apex/model/src/contract.ts`, `NativeContext.query`: Runs SOQL given as a string (Database.query): as inline SOQL. Its bind variables are the keys of `binds` (lowercase names), or without a map the locals of the code that called Database.query.
- `packages/apex/model/src/contract.ts`, `NativeContext.sosl`: Parses SOSL given as a string (Search.query), as inline SOSL is parsed. Text the parser rejects is a NotImplementedError.
- `packages/apex/model/src/contract.ts`, `NativeContext.createStub`: Test.createStub: an object of a user class or interface whose methods call the StubProvider's handleMethodCall. Raises the org's refusals; null if the org gives none for the type.
- `packages/apex/model/src/host.ts`, `ProgramPort.triggersOn`: The triggers on an SObject, for one event or for all, in the order they were loaded. Each runs on a call stack of its own, and its failure is returned, not thrown (docs/explanation/design/saves.md).
- `packages/apex/model/src/contract.ts`, `ProgramPort.stackTraceOf`: The stack trace of an uncaught exception as `getStackTraceString` gives it, innermost frame first; empty when raised in platform code.
- `packages/apex/model/src/contract.ts`, `NativeContext.userFields`: The instance fields and properties of a user object, superclasses' first, each class's in source order; null for an object of no user class. A property's get and set run its accessors.
- `packages/apex/model/src/contract.ts`, `NativeContext.blankObject`: A user object with every field null, built without running constructors or initializers, as JSON.deserialize builds one (case json/011). null if the type is no user class that can be instantiated.
