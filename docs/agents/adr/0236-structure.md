# The design follows what an org does, and native classes are registered, not built in

## Context

Modules were once split by size and added side by side, and each passed the whole instance on. Finding where something happens took a search, and parts imported each other.

## Decision

Parts are folders and packages named for what an org does, each with one entry, and imports go down only (`scripts/import-order.json`). A lower part declares a port for what it needs from above. File length decides nothing.

Native classes are defined on the registry and the interpreter reads them. Enum constants are objects with a native name and ordinal, a one-letter type name is a type variable, a getters map is present only when a class lists all its properties, and a set of native classes is listed once, by its line in its part's class list.

## Consequences

callerFrame and similar fields are the channel between the interpreter and the natives. A native class that breaks a convention fails as a missing type or a wrong overload.

## In the code

- `packages/apex/interpreter/src/run/run.ts`, `Run`: One run: its state and entry points. The statement and expression dispatch (`compileStmt`, `compileExpr`) turns source into closures that take the run first. index.ts exposes only the runtime API.
- `packages/apex/interpreter/src/run/run.ts`, `Run.callerFrame`: The code that made the latest static native call: where Database.query finds its locals to bind.
- `packages/apex/interpreter/src/program/registry.ts`, `NativeClass.getters`: Read-only instance properties, lowercase name → property; present when the class lists them all.
- `packages/apex/interpreter/src/program/registry.ts`, `NativeRegistry.defineClass`: The interpreter knows an enum constant by its native { name, ordinal }.
- `packages/apex/interpreter/src/program/registry.ts`, `pickOverload.fits`: Every one-letter type name is a type variable.
- `packages/apex/classes/src/native-classes.ts`: A set left out of the list is not registered, and its classes show up as "not implemented: type X".
