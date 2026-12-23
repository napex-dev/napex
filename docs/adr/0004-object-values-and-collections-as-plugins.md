# One reference value kind; collections are native classes in a plugin

Objects get one runtime value kind, `{ t: 'Ref', v: ApexObject }`. An `ApexObject` carries its runtime type (with type arguments, which casts and `instanceof` on `List<String>` need), its user-declared fields, and an opaque `native` slot owned by a native class. A single shape covers user objects, native objects, and user classes that extend native ones, such as custom exceptions extending `Exception`.

List, Set and Map are native classes in a stdlib plugin, not interpreter tags. The interpreter reaches them only through protocols: `for (x : xs)` calls `iterator()`, and `xs[i]` calls `get`/`set`. Native code reaches user overrides (`equals`, `hashCode`, `toString`, `compareTo`) through `NativeContext`, so Map and Set key equality has exactly one definition.

## Considered options

- **First-class `List`/`Set`/`Map` tags in `Value`.** This would give a simpler interpreter and a faster for-each, but collection semantics would live in the core and not be replaceable by a plugin. It was rejected because the PRD keeps the core small and everything else in plugins, and because user `Iterable` classes would need a second code path anyway.

## Consequences

- Plugin-defined fields on native objects are not part of the API until a test needs one. Native state stays behind methods.
- The tag is `Ref`, not `Object`, so it cannot be confused with Apex's `Object` type.
- Native classes declare constructors that fill in the `native` slot of an object the runtime created, so the same constructor works when a user class extends a native one. Collection creators use only the no-argument constructor plus `add`/`put`; `new T[n]` adds n nulls. Array types are `List<T>` from the parser on.
- `Map.keySet()` is a live view of the Map's keys in the org (collections/021): removing from it removes the entry. The Set shares the Map's hash table.
- `System.Type` values (`Foo.class`, `Type.forName`) are objects of the native class `Type` whose native slot names the denoted type. The plugin API owns that shape (`typeValue`, `denotedType`) because the runtime creates class literals itself. `NativeContext.findType` and `construct` let the plugin resolve names and run `newInstance()` without reaching into the interpreter.
- Casts and `instanceof` share one rule: `v instanceof T` is true exactly when `(T) v` succeeds (ops suite). Generic arguments are checked: Lists and Map values are covariant; Set elements and Map keys are not.
