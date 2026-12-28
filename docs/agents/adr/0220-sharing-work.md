# Compiled code and class knowledge are shared between runs and hold nothing of any one run

## Context

A test session makes many runtimes from one project, and compiling or checking each class once per test class would dominate run time.

## Decision

Closures capture only what the source settles and get the run as arguments. A World caches what is worked out about one set of loaded classes, is reused by runs that agree on every name asked for, and forms, checks, seed layers and query parses are cached.

## Consequences

A cache or closure must never store a value of a run. Link results are kept only while the world is the same, and script methods link each time.

## In the code

- `packages/apex/interpreter/src/index.ts`, `RuntimeOptions.checkCache`: The kept checks of loaded classes, shared by the runtimes a session makes one after another from the same project, schema and native classes: a class most test classes reach is then checked once, not once each.
- `packages/apex/interpreter/src/index.ts`, `runtimeFactory`: Makes runtimes over the same native classes, schema and data. Each starts from nothing; they share what does not change with a run: the native registry, the model of each class source, and what has been worked out about the classes (docs/explanation/design/language.md).
- `packages/apex/interpreter/src/index.ts`, `runtimeFactory.visible`: The list itself when nothing is added to it: the record store keeps the stored form of a list it has seen.
- `packages/apex/interpreter/src/index.ts`, `runtimeFactory.visible.list`: One merged list per seed list, so every run of the seed shares the seed layer built from it.
- `packages/apex/interpreter/src/index.ts`, `newRuntime.loadedCheck`: Loaded classes are checked once per set of classes, not per script.
- `packages/apex/interpreter/src/index.ts`, `newRuntime.checkLoaded`: Loaded classes compiled in the org (they were deployed); a problem there is a checker bug, reported loudly.
- `packages/apex/interpreter/src/compile/bodies.ts`, `Compiled`: Compiled forms by the declaration they come from, for the life of the process. A census run's go on past Gaps and a coverage run's have probes, so each is kept apart from the plain ones.
- `packages/apex/interpreter/src/compile/compiled.ts`, `Code`: A compiled expression. It captures only what the source fixes; the run arrives in `rt` and `f`.
- `packages/apex/interpreter/src/compile/compiled.ts`, `Build.names`: Names are looked up when the code first runs, so a declaration puts a new scope here and leaves the one code before it was compiled in.
- `packages/apex/interpreter/src/compile/compiled.ts`, `linked`: What `link` works out, kept while the run's world is the one it was worked out in. A script method's names can change while the script runs, so it links each time.
- `packages/apex/interpreter/src/host/context.ts`, `CallContext`: The NativeContext of one native call. Its methods live on the prototype: a context is made for every native call, so making one costs four fields, not a closure per method.
- `packages/apex/interpreter/src/coverage/probes.ts`, `Probe`: Records its lines in the run it is given. It holds only places in the source (docs/explanation/design/language.md).
- `packages/apex/interpreter/src/database/soql.ts`, `parsedSoql`: The parse of a query text, made once: tests ask the same queries many times, and the AST is read-only.
- `packages/apex/interpreter/src/database/soql.ts`, `parsedSoql`: A text with an Id in it is new each time.
- `packages/apex/interpreter/src/program/world.ts`, `World`: Holds no state of a run, and nothing a run's own set of loaded classes decides: runs whose sets agree on every name either code asked for share it (`Worlds`). What only the run knows, such as the class a string names, is asked of `Interpreter.classes`.
- `packages/apex/interpreter/src/program/world.ts`, `Worlds`: The worlds of the runtimes a session makes one after another from one project. A test class loads the classes its source can reach, so the sets differ from one to the next and still agree on what every shared class's code names.
- `packages/apex/interpreter/src/program/world.ts`, `Worlds.over`: The latest few are kept: a set that agrees with none of them is rare.
- `packages/apex/interpreter/src/program/registry.ts`, `NativeClass.enumConstants`: An enum's constants, in order: one object each, shared by every run.
