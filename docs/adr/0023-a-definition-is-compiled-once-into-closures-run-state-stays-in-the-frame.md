# A definition is compiled once into closures; run state stays in the frame

The flow runner (docs/adr/0022) is about to be built, and the Apex interpreter is the largest cost left in a test run: after the work in commit `1b2d9a2`, about two thirds of the 12 s a 222-class project takes on one thread is the interpreter walking the syntax tree, deciding for every node, every time it runs, what kind it is, which variable a name means and which method a call reaches. Those answers do not change between executions.

So an engine does not walk a definition each time it runs. It compiles the definition once, on first use, into a **compiled form**: a tree of JavaScript closures in which everything that cannot change is already decided. Running it is calling those closures. The flow runner is built this way from the start and sets the pattern. The Apex interpreter moves to it later, in stages, each one measured.

This is not a transpiler. No JavaScript source is generated, and no closure implements Apex or flow behaviour itself. A closure calls the helpers that hold the behaviour today (`binaryOp`, `callMethod`, `convert`, DML, the query engine, the formula evaluator), so what the org does stays in one place, pinned by the same conformance cases.

## The rules both engines follow

1. **Compiled on first use, kept by the definition.** A compiled form is kept in a `WeakMap` keyed by the parsed definition (a method's declaration, a flow), for the life of the process. Every run of a session shares it, as they share the parsed files and the checks of loaded classes since `1b2d9a2`. A worker thread compiles its own.
2. **No run state in a compiled form.** A closure captures only what the definition fixes: constants, slot numbers, other compiled forms, the source location. It never captures an interpreter, a frame, the org store, statics, limits or the running user. Everything of a run arrives in the frame it is called with. This is what makes sharing across runs correct, and a test method's isolation (docs/adr/0013) is unchanged.
3. **Names are resolved at compile time.** A local variable or a flow variable is a numbered slot in the frame, not a name looked up through scopes. A name the compiler cannot place (a dynamic reference) keeps the lookup by name.
4. **What a compiled form resolved is checked before it is reused.** A call bound to a method, or a flow element bound to a subflow or an Apex action, rests on what that name resolved to. Two test classes of one session load different sets of classes, so a compiled form records the names it resolved and what they resolved to, and is compiled again when one of them now resolves to other code. The kept checks of loaded classes do the same (`packages/types/src/checker/cache.ts`).
5. **Behaviour lives in the shared helpers.** Limits are charged, records are saved and values are converted inside the helpers, never in a closure, so a flow and Apex code doing the same thing are counted and refused the same way.
6. **A gap is raised when the code runs.** A construct the compiler does not handle compiles to a closure that raises the gap, with its location, when it is reached. Compiling never raises one: unreached code that Napex cannot run must not fail a run, as today.
7. **One place sets the source location.** A closure that can raise sets the current location through one helper, the compiled counterpart of `Interpreter.located`, so stack traces and the line of a raised exception (docs/adr/0005) read as they do now. A closure that cannot raise (a literal, a slot read) sets nothing.
8. **Definitions stay read-only.** A parsed file is one object shared by every run, and a compiled form hangs off it. Nothing writes to an AST node or a flow definition after it is read.

## Considered options

- **Rewrite the Apex interpreter first, then build the flow runner on its pattern.** Rejected. It puts the riskiest change, under 1,349 tests and the conformance suite, in front of a correctness gap: tests that depend on a flow give wrong results today. A flow has about fifteen element kinds and no behaviour to preserve, so a wrong first design is cheap to redo there. The order of execution also changes what a test run spends its time on, so the interpreter is better measured after it.
- **Generate JavaScript source from Apex and run it.** Rejected. Apex numbers, nulls, string comparison and exceptions are not JavaScript's, so the generated code would call the same helpers anyway, and stack traces, limits and the debugger would have to be rebuilt on top of generated text.
- **A bytecode and a loop that runs it.** Rejected. It is a second machine to build and debug, and V8 already optimises closures well; a bytecode loop in JavaScript is usually no faster.
- **Walk the flow definition each time, as Apex is walked today.** Rejected. It is the design this record moves away from, and it would be rewritten once flows fire on every save.
- **Compile only Apex expressions, as a contained trial.** Not rejected: this is the first stage of the Apex work if evidence is wanted before the rest.

## Consequences

- The flow runner is the first user of the rules above. Where it finds one of them wrong, this record is replaced before the Apex interpreter follows it.
- The Apex interpreter keeps its tree walk for everything not yet compiled, so the move can land one node kind at a time. The hottest paths go first: local variable access, method calls, loops.
- Rule 2 is easy to break without noticing: a closure that captures a frame works for one run and leaks state into the next. A test that runs the same definition in two runs with different data is the guard.
- A worker holds the compiled forms of everything it has run, on top of the parsed files and checks it already holds (about 130 MB live per worker today).
- This replaces one line of docs/adr/0018: "Cache the checker's results" was rejected there because the check was not a measurable cost and its key would need the whole class set. With many test classes in one session the check was a fifth of the run, and the key is the set of names a class resolved, not the whole class set.
