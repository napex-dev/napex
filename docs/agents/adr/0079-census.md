# A census run goes on past Gaps with assumed values and never counts such a method as a pass

## Context

A census run exists to list every Gap a test method meets, not to prove behaviour. A census goes past a Gap with assumed values, which can lead to loops or errors a real run never meets.

## Decision

Statements, expressions and field initializers that meet a Gap are skipped or take a neutral value. A method that met any Gap fails, naming the first one, and a census crash is reported as a Gap.

## Consequences

Coverage is ignored in a census run. Compiled forms for census runs are kept apart from plain ones, and expressions are not merged into the code around them.

## In the code

- `packages/apex/interpreter/src/run/census-verdict.ts`, `withCensus`: A method that ran past a Gap went on with assumed values, so what it did proves nothing (docs/explanation/design/principles.md): it is a failure that names the first Gap, whatever the run ended in, and carries every Gap it met. A method that met none is as it ended.
- `packages/apex/interpreter/src/index.ts`, `TestMethodResult.census`: A census run only (docs/explanation/design/tests.md): every Gap the method ran past. Such a method is a failure, never a pass.
- `packages/apex/interpreter/src/index.ts`, `RuntimeOptions.coverage`: A coverage run (docs/explanation/design/coverage.md): runTests gives the lines its tests hit. Ignored in a census run, whose lines prove nothing.
- `packages/apex/interpreter/src/index.ts`, `newRuntime.runTests.setupHits`: A census run: what @TestSetup ran past counts for every method, as it ran for each.
- `packages/apex/interpreter/src/index.ts`, `runEntry`: A census run goes on with assumed values, which can end in a loop or an error the real run never meets (docs/explanation/design/tests.md).
- `packages/apex/interpreter/src/compile/compile-names.ts`, `leftCode`: The value left of a dot, as a link. A name or a dotted name on the left meets its errors as part of the whole chain (docs/explanation/design/tests.md).
- `packages/apex/interpreter/src/compile/compile-operators.ts`, `testCode`: In a census run each expression goes on past its own Gaps, so none is merged into the one around it.
