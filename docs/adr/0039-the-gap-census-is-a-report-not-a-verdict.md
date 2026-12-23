# The gap census is a report, not a verdict

Decided by the order in docs/adr/0032 (agents decide), for issue #262 (part of #236). A run stops a method at its first Gap (docs/adr/0022), so each run shows one Gap per method and fixing it only moves the stop. The census runs each method past its Gaps with neutral values, records every Gap it meets and ranks them, as the prototype of 2026-12-21 did by hand.

The four open questions:

1. **Census only, or also verdicts?** Census only. A method that ran past a Gap went on with values the run assumed, so what it did proves nothing: it is never a pass. In a census run such a method is counted as not implemented (it names its first Gap and carries all of them), whatever it ended in, so no tool that reads the results can take it for a pass. The ranked list is a separate report; there is no "unverified pass".
2. **A static scan for absent members as well?** Not here. The checker already reports what it can know without running (a class that does not compile, a method no overload takes, docs/adr/0032 and issue #333), and `napex check` lists missing members of the project's own data. What the census adds is what only a run meets: the Gaps behind a value. A scan would find members no test reaches, which no suite waits on. It can be a later report built on `napex gaps`.
3. **Is missing project data a Gap?** It is a Gap, reported as a separate category. A Gap that names data the project did not give the run (the schema or mirror lacks an object or field, an `@InvocableMethod` is not in the source, an org setting was not read) is listed apart from the platform's Gaps, because the fix is on the project's side (a retrieve, a `--source` folder, a flag), not in Napex's code. The category is read from the Gap's words, which the stdlib keeps stable ("schema lacks", "in the project's source", "is not read in this run"); a Gap that matches none is the platform's. Classes that did not compile are a third list with their problem. `napex doctor` does not exist yet; its report on a project's data can take this list as its input.
4. **The flag, the output, the exit code.** `napex test --census`, on one class, several or `--all`. It prints the usual summary, then the Gaps ranked by the methods that met them, each with the methods it alone blocks; `--json` adds a `census` object next to `summary` and each method's own hits. The exit code is the one the same run gives without `--census`: non-zero when any method failed, and a method that met a Gap has failed.

## How it goes on past a Gap

One collector (`Census`, in plugin-api) belongs to one runtime. It reaches the places that go on past a Gap through the interpreter and `NativeContext.census`; a run without one has none, so a Gap stops it as always. There is no global and no environment variable. The places, each calling `record`:

- a statement: skipped, a skipped `return` returns null, a skipped declaration leaves its variables null;
- an expression: the neutral value of its static type;
- a field initializer: the field is left as it was;
- a save phase of the order of execution: skipped;
- an org setting that was not read: read as off; one with a value no recording covers: taken as it is;
- a flow element: ends its interview; a flow batch: does nothing, and its interviews go on;
- the test entry: a Gap that stops the method anyway, and an endless loop (one Gap met 2,000 times at one place) or a JS error an assumed value led to, end the method with a census Gap of their own.

## Considered options

- **Report passes that ran past Gaps as "unverified".** Rejected: it invites reading them as passes, and docs/adr/0022 says a Gap never passes as a wrong answer.
- **An environment variable, as the prototype had.** Rejected: a process-wide switch and a global collector reach every worker thread and every test the same way; the collector is passed instead.

## Consequences

- The Nebula Logger run of the prototype is not reproduced: the Gaps it found have been implemented since, and a census run of it is now the strict run (1,448 of 1,449 methods, none blocked).
- A method that fails for its own reasons behind a Gap is a failure either way; the census does not say which.
