# The checker reports only what it is sure of

## Context

Its knowledge has gaps: platform classes the standard library does not describe, foreign superclasses, compile errors of the org that no case holds (#122).

## Decision

Such cases type as unknown and report nothing; assignability answers 'no' only when certain.

## Consequences

Some compile errors the org would give are missed. A false compile error, which would stop code the org runs, is avoided. The missing-field notes for `napex check` are collected separately from problems.

## In the code

- `packages/apex/type-checker/src/checker.ts`: The type checker: finds the compile errors an org would report, and gives every expression a static type the interpreter can read. It reports only what it is sure of. Wherever its knowledge has a gap (a platform class the standard library does not describe, a superclass that is not user code), the type is `unknown` and nothing is reported. A false compile error would stop code the org runs, so soundness wins over coverage.
- `packages/apex/type-checker/src/checker.ts`, `NativeTypeInfo.staticLookup`: Present when the class has members named by data, which only a run can tell.
- `packages/apex/type-checker/src/checker.ts`, `Choices`: The method or constructor a call takes, by its `CallExpr`, `NewExpr` or `CtorCallExpr`; a call the checker cannot decide has none, and the interpreter chooses from the run-time values (docs/explanation/design/language.md).
- `packages/apex/type-checker/src/checker.ts`, `MissingField`: A field the code reads or writes on an object whose describe does not list it, noted whether or not the org's message for it is known (docs/explanation/design/project.md).
- `packages/apex/type-checker/src/checker.ts`, `CheckResult.problems`: In source order; the org reports the first.
- `packages/apex/type-checker/src/checker.ts`, `CheckResult.missingFields`: The fields the schema lacks that the code reaches, for `napex check`; a run reports only the problems.
- `packages/apex/type-checker/src/checker.ts`, `Checker.exprInner`: A List of rows, or one row when assigned to an SObject (soql/004): left unknown.
- `packages/apex/type-checker/src/checker.ts`, `Checker.assignable`: Whether a value of type `from` can be assigned to `to`: 'no' only when certain, so 'maybe' covers everything the checker cannot decide.
- `packages/apex/type-checker/src/walk/expressions.ts`, `member`: A name the describe lacks may be a child relationship that source does not list.
- `packages/apex/type-checker/src/walk/expressions.ts`, `checkUnreachableField.mayBeNamespace`: A three-part name asks the schema whether the first part is a namespace, which it answers with true for any member it cannot list (case compile/119).
- `packages/apex/type-checker/src/walk/calls.ts`, `refuseNonStatic`: Silent when several overloads fit or a superclass declares the method, which no case records (case compile/119).
- `packages/apex/type-checker/src/database/soql.ts`, `queryRefusal`: Anonymous Apex is refused these at compile time (soql/065, 066). A class is refused WITH SECURITY_ENFORCED from API 67 and takes WITH SYSTEM_MODE (case compile/002).
- `packages/apex/type-checker/src/database/query-rules.ts`, `dateCallProblem`: soql/134: a date function of a field that holds no date. The org shows the query as far as its WHERE.
- `packages/apex/type-checker/src/database/soql-columns.ts`, `queryProblem`: Over several lines the column counts the text with each run of white space as one space, the line shown is the first, and a query that opens on its own line gets the message alone, as does a first line too long for the window (cases soql/338 to 341).
- `packages/apex/type-checker/src/types/typing.ts`, `isInvalidType`: A bare name may be an inner type inherited from a superclass that is not user code.
- `packages/apex/type-checker/src/types/typing.ts`, `isInvalidType`: `Outer.Missing`, `ns.Native.Inner`: the checker does not know every inner type of the left side.
- `packages/apex/type-checker/src/types/user-overloads.ts`, `subtypes`: The checker's static types as the overload rules see them. 'maybe' wherever the checker's knowledge of a hierarchy has a gap.
- `packages/apex/type-checker/src/types/static-type.ts`, `StaticType`: `unknown` means the checker cannot tell (a gap in its knowledge, such as a platform class the standard library does not describe). It never causes a compile error: the checker reports only what it is sure of.
- `packages/apex/type-checker/src/checker.test.ts`: Soundness: what the checker cannot know, it must not report. The org's own code is the big check (`napex validate --project`); these pin the rules.
- `packages/conformance/src/checker-soundness.test.ts`: Checks the compile cases again without the labels, the flows or the schema, since the other checks always hand the checker all of them.
- `packages/apex/type-checker/src/walk/expressions.ts`, `checkSplitAfterType`: The org refuses white space or a comment between a type or namespace name and its dot (`System\n.debug`, `String .valueOf`), in every API version, and allows it after a value (`Account.SObjectType\n.getDescribe()`) (cases types/215 to 218).
- `packages/apex/type-checker/src/types/static-type.ts`, `refusedScalars`: Between the scalar types only String and Id, the numeric widenings, Decimal and Double, and Date to Datetime convert (case compile/001 records every pair).
