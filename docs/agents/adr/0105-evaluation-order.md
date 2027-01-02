# Operands, initializers and constructors run in the order the org runs them

## Context

Evaluation order is observable through side effects, static initialization and errors.

## Decision

A qualifying class is readied before the value assigned is evaluated, the left of a dot is evaluated before the right side, the arguments of a method are evaluated before a null receiver is refused, and SObject fields are set as written. A class with an explicit constructor runs its field initializers before the superclass constructor; one without runs them after.

## Consequences

Reordering evaluation for performance changes results.

## In the code

- `packages/apex/interpreter/src/calls/members.ts`, `constantTexts`: case tests/Tst_ForwardReferenceThroughAMethod. The org holds a `static final` String literal before any static initializer of the class runs, so a field above it reads it. A field that is not final, a concatenation, a call, a number and an instance field are still null there.
- `packages/apex/interpreter/src/compile/compile-assign.ts`, `NamedTarget.through`: The class whose name qualifies the member: it is readied before the value is evaluated.
- `packages/apex/interpreter/src/compile/compile-assign.ts`, `assignMember`: `value.name = x`, remembering the last class or object written to. The value left of the dot is evaluated, and refused when null, before `x`.
- `packages/apex/interpreter/src/compile/compile-calls.ts`, `valueCall`: On a null receiver the arguments run first, so an error they throw wins. The receiver is read before them: one that an argument fills is still null. `?.` skips them (case core/233).
- `packages/apex/interpreter/src/compile/compile-new.ts`, `onSObject`: `new Account(Name = 'x', ...)`: fields are set in the order written (case sobjects/001).
- `packages/apex/interpreter/src/calls/construct.ts`, `construct`: Runs one class's part of construction. Observed order (cases inherit/003, 013, 031-034): a class with an explicit constructor runs its own field initializers first and then its superclass constructor; a class without one runs its superclass constructor first and then its field initializers.
- `packages/apex/interpreter/src/calls/construct.ts`, `construct`: No constructor of its own fits: the default one, or, under a native base such as Exception, the native constructors (cases exceptions/008, 017).
- `packages/apex/interpreter/src/compile/compile-field-errors.ts`, `fieldErrorCode`: Only a plain path is evaluated twice (here, and again by the ordinary call when this is no field error).
- `packages/apex/interpreter/src/calls/members.ts`, `Access.prepare`: On a static member: runs its class's static initialization, as reaching the member does before the value to assign is evaluated.
- `packages/apex/interpreter/src/calls/new-instance.ts`, `newWithoutArguments`: An exception class has the platform's constructors beside its own.
