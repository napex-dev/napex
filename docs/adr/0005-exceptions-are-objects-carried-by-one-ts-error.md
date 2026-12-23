# Exceptions are objects, carried by one TypeScript error

An Apex exception is an ordinary object (`ApexObject`) of a class that extends the native class `Exception`. Its message, cause, line and stack trace live in the `native` slot, owned by the stdlib exceptions plugin. The interpreter unwinds with one TypeScript error, `ApexException`, which carries the Apex type, message and line, and, once there is one, the object (`ApexException.object`).

- `throw e` wraps the object in a new `ApexException`, reading type, message and line through the object's `getTypeName()`, `getMessage()` and `getLineNumber()`. The reported line is the line where the object was **constructed**, not thrown (cases exceptions/010, 027, 031, 033).
- Native code raises exceptions as before: `throw new ApexException('System.ListException', msg)`, with no object. The runtime captures the call stack where the error first meets a source location, and creates the object only when a `catch` clause needs it, through the native class's `raised` hook. A raised exception prints as `System.NullPointerException: msg`; one constructed by Apex code prints as `ListException:[]: msg` (exceptions/009, 023), so the hook is separate from the constructors.
- User classes extend `Exception` through `NativeClassDef.extensible`. A subclass gets the native constructors `()`, `(String)`, `(Exception)` and `(String, Exception)` when none of its own fit (exceptions/008, 017).
- `System.LimitException` is never caught (core/029).

## Considered options

- **Create the object eagerly for every raised exception.** This is simpler, since the error always has an object, but every native exception type would need to be registered before any code that merely lets it pass could run. It was rejected: uncaught `FinalException` cases already pass without a registered class.
- **Make exception state a runtime concern, outside the plugin API.** It was rejected because `Exception` has methods like any native class, and ADR 0004 already gives user subclasses of native classes one shape.

## Consequences

- Catching a system exception whose class no plugin registers is a gap (`not implemented: catching System.X`), not a wrong answer.
- `NativeContext.callStack()` exposes the Apex call stack, innermost frame first, with Apex's frame names (`Class.Foo.bar`, `AnonymousBlock`). Frames whose Apex name has not been observed (constructors, accessors, script methods) have a `null` name, and `getStackTraceString()` fails loudly on them.
