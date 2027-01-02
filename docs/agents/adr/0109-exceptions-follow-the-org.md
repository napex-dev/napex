# Exceptions reproduce the org's names, messages and error details

## Context

Apex code and tests read exception type names, messages, stack traces, failed rows and the errors left on records.

## Decision

Exception state records whether the platform raised it, and the System classes and DmlException follow what recordings show, including their irregularities.

## Consequences

A change that tidies a name or message to be consistent breaks conformance. A new System exception is added only with behaviour it is known to have.

## In the code

- `packages/apex/classes/src/system/exceptions.ts`, `ExceptionState.raised`: Raised by the platform, not constructed by Apex code: changes the debug format (exceptions/009, 023).
- `packages/apex/classes/src/system/exceptions.ts`, `SYSTEM_EXCEPTIONS`: System exceptions that are plain subclasses of Exception. Add one only with the behaviour it is known to have; DmlException, for example, has methods of its own.
- `packages/apex/classes/src/system/exceptions.ts`, `typeName`: The org names this one with a lowercase namespace (cases compression/004).
- `packages/apex/classes/src/system/exceptions.ts`, `LIMITED_CONSTRUCTORS`: A platform exception has the constructors the org compiles, not the four of Exception by right; a hidden one is "Method is not visible" (cases compile/255-262).
- `packages/apex/classes/src/system/exceptions.ts`, `exceptionsClasses.register.constructors`: The cause's message is not used (exceptions/008).
- `packages/apex/classes/src/system/exceptions.ts`, `register.instance.getStackTraceString`: Innermost frame first; Apex always prints column 1 (exceptions/026).
- `packages/apex/classes/src/system/exceptions.ts`, `exceptionsClasses.register`: Only constructible from a test (or Aura/Visualforce): anywhere else the constructor is a LimitException (exceptions/040-045, tests/Tst_Aura). The message given is ignored until setMessage, which rejects null; a component is sent it (aura-errors.ts).
- `packages/apex/classes/src/system/exceptions.ts`, `register.constructors.impl`: toString prints the qualified type (tests/Tst_Aura)
- `packages/org/src/saving/order-of-execution/exception.ts`, `dmlException.recordedUpsert`: An upsert of a record with an Id names it like the other verbs do. Recorded: a refusal for sharing (case tests/Tst_Sharing), a row without a key (case dml/308) and an added error (case dml/1244); other failures are not.
- `packages/org/src/saving/order-of-execution/exception.ts`, `dmlException`: A save the trigger depth ended, or the refusal that wrapped it, tells the trigger frames above how to pass it on (case triggers/023).
- `packages/org/src/saving/order-of-execution/exception.ts`, `dmlException`: The exception has one entry a failed row, its first error. Every error with a field, the rows' later ones too, stays on the failed record, the last one for a field winning (cases sobjects/060, 068, dml/1170-1175).
- `packages/apex/interpreter/src/calls/calls.ts`, `callSuper`: In an exception class `super.toString()` inside `toString()` calls that `toString()` again, also over a `toString()` in a class between, and the org's failure differs from run to run, so it is the Gap `super.toString() in an exception class's toString()` and no recording is committed. Seen on API 68.0: anonymous Apex declaring the class and printing `new XException().toString()` is refused by the SOAP call itself with `UNKNOWN_EXCEPTION: An unexpected error occurred. Please include this ErrorId`; in a test run the method failed once with `System.LimitException: Maximum stack depth reached: 592`, once with `System.NullPointerException: Attempt to de-reference a null object`, and over a class between with `System.LimitException: Maximum stack depth reached: 589`, each with the frames of the recursion.
- `packages/apex/interpreter/src/calls/calls.ts`, `superOfException`: With no `toString()` in a class above, `super.toString()` is the object's own `toString()`, override included. `super.getTypeName()` names the superclass, not the object's class, and Exception is named `System.ApexBaseException` (cases inherit/059-061).
- `packages/apex/interpreter/src/operators/value-semantics.ts`, `stringify`: An exception that overrides `toString()` prints as what it returns, `: ` and the message it holds; `toString()` called alone does not add them (case inherit/060).
- `packages/apex/interpreter/src/run/exceptions.ts`, `throwValue`: An uncaught exception shows the message and line it holds, not an overridden `getMessage()` or `getLineNumber()` (case inherit/062).
- `packages/apex/type-checker/src/classes/declarations.ts`, `checkExceptionOverrides`: `getTypeName()` cannot be declared, refused without a line; `initCause` returns void (cases compile/192, 194). An override needs `public` or `global`, and `toString()` also takes `protected`; its refusal for `toString()` is worded as for any method with no such modifier. `toString()` needs no `override`, and without it any return type is accepted; with it another return type overrides nothing. `System.Exception` is the return type `Exception`, while `System.String` and the other names the org refuses keep their own refusal (cases compile/022, 196-199).
- `packages/apex/classes/src/system/exceptions.ts`, `copyState`: A job reads a queued exception as one of two kinds. A project's own exception, `RetryableException`, `IllegalArgumentException` and `InvalidHeaderException` lose line and stack trace, thrown or not; the other System exceptions keep them. A `DmlException`'s rows keep only index and Id, also through several copies of a stateful batch. An exception the platform raised is copied only where its type is recorded (`KEPT_WHEN_RAISED`), so a `SearchException`, a `SecurityException` and the rest are a Gap (cases async/015, 017, 038, 040).
- `packages/apex/classes/src/system/exceptions.ts`, `refuseConstructed`: `getNumDml()` and every row accessor of a DmlException the platform never raised end the transaction, also in a job (cases exceptions/133-135, async/039).
