# Apex is compiled to closures that every run of a worker shares

The interpreter walked the syntax tree: each evaluation of a node chose its case again, looked its names up again and threw a signal for each `return`. A test suite runs the same code many thousands of times, so most of its time went to finding out what was already known.

A method body, an initializer and an expression are now compiled once, on first use, to JavaScript closures (`Code`, `Test` and `Run` in `runtime/src/interpreter/compiled.ts`).

- **A closure captures only what the source fixes.** The run arrives as its arguments: the `Interpreter` and the `Frame`. A closure that captured a run's value would carry it into the next test.
- **Local variables are slots** of an array, not entries of a map. How a statement ends is a number it returns, not an exception.
- **Compiled forms are kept by declaration**, in WeakMaps, and are shared by every run of the process.
- **What depends on the loaded classes is a link.** Which class a name means, or which method a call reaches, can differ between two test classes that reach different sources. A closure keeps such an answer with the `World` it was found in, and finds it again when it runs in another. A `World` never points to an `Interpreter`.
- **Test classes share a world** when no name that was looked up would get another answer: `Worlds` compares the classes and the names that were looked up and not found.
- **A session's runtimes share what they only read**: the native registry, the schema, the flow runner and the model of each class source (`runtimeFactory`).

The rest of a run is organised the same way: what is worked out from data that does not change is kept with that data. The store returns the same array of rows until a row of the object changes, so an index over the rows is kept by the array. The describe of an object is one object, so its picklists, defaults and formulas are kept by it.

## Considered options

- **Generating JavaScript source** and evaluating it. It would remove the calls between closures, but needs source maps for Apex line numbers in stack traces, and an `eval` in every worker.
- **Compiling again for each test class.** Simple, and slower than walking the tree for a class that runs a method once.
- **More workers.** Measured on 12 cores: 8 and 10 workers finish no sooner than 6, as each slows the others.

## Consequences

- A new expression or statement is a compile function in `interpreter/compile-*.ts`: what the source settles is worked out before the closure is returned, the rest inside it.
- A cache must be keyed by something that is replaced when its input changes (a declaration, a describe, an array of rows, a world). A cache keyed by a name alone leaks between tests.
- With docs/adr/0054 and 0055, NPSP's 3,999 test methods take 10 seconds on 6 workers; they took 33.
