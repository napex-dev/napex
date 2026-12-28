# Limit and assert exceptions cannot be caught and skip finally blocks

## Context

The org treats some exceptions as ending the transaction.

## Decision

LimitException and AssertException are never caught and finally does not run for them, nor for a Gap or a host stop. A FinalException in a trigger ends it as the DML's error, and a thrown exception reports the line where it was constructed.

## Consequences

A broad catch or finally in the interpreter must preserve these exits.

## In the code

- `packages/apex/interpreter/src/run/catchable.ts`, `UNCATCHABLE_TYPES`: Exceptions of these types are never caught by a catch clause, not even `catch (Exception e)`, and finally blocks do not run (cases core/029, exceptions/035, 037, 038). Some FinalExceptions are too, but by flag on the exception (ApexException.uncatchable), not by type.
- `packages/apex/interpreter/src/run/catchable.ts`, `endsTriggerAsDmlError`: A trigger that ends in an exception no Apex catches: a FinalException ends the trigger as the DML's error (case triggers/009).
- `packages/apex/interpreter/src/compile/compile-statements.ts`, `tryStmt`: try/catch/finally. `finally` runs after normal completion, return, break, continue and Apex exceptions; an exception it throws replaces the pending one (cases exceptions/006, 020-022, 025). A gap or a limit exception skips it, so the gap stays what the run reports.
- `packages/apex/interpreter/src/compile/compile-statements.ts`, `tryStmt`: A limit or assert exception skips finally too (cases exceptions/035, 037).
- `packages/apex/interpreter/src/run/exceptions.ts`, `throwValue`: `throw value`: the error carries the object, and the line is where the object was constructed (cases exceptions/010, 027, 031, 033).
- `packages/apex/interpreter/src/run/stop.ts`, `ApexStopped`: Thrown when the running work was asked to stop. No Apex catches it and no finally block runs, as it is no ApexException.
