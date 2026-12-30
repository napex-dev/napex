# A language feature

Syntax, types and statements go through the parser, the checker and the runtime. The `switch` over statements and expressions of each (`map.ts`, `checker.ts`, `compile.ts`) calls the code for the concern:

1. the AST node in `packages/apex/parser/src/ast.ts`, mapped by a `mapX` function in `packages/apex/parser/src/map/`;
2. its type rules in `packages/apex/type-checker/src/`. A compile error's text matches the recording's `compileProblem` exactly;
3. running it in `packages/apex/interpreter/src/`, compiling in `compile/`;
4. its coverage (docs/explanation/design/coverage.md): which of its lines count, as a `case` in `coverage/coverage-lines.ts` (the switches there are exhaustive), and a probe (`coverage/probes.ts`) where the compiled form runs each of them. `packages/apex/interpreter/src/coverage/coverage-probes.test.ts` fails on a line that counts and has no probe; add the syntax to a class of `cases/coverage/`, which also records what the org counts.
