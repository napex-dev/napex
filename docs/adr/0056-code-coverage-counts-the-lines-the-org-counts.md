# Code coverage counts the lines the org counts

A deploy to production needs 75% of the Apex lines covered, and at least one covered line in every trigger. Until now that number came only from the org, after a deploy and a test run. `napex test --coverage` gives it locally.

## The number

- **The org is the oracle** (docs/adr/0001). Which lines count, and which of them a run covers, is recorded from a scratch org's `ApexCodeCoverage` rows. A local number that follows rules of its own would be close to the org's and never equal to it, so nobody could act on 74% or 76%.
- **Lines, as Salesforce reports.** No branch or function coverage: the org has neither, and a second number would compete with the one that decides a deploy.
- **Test classes do not count**, neither as covered nor as uncovered lines.
- **Which lines count is read from the source; which are covered comes from the run.** Both ask one function for the lines of a syntax node, so a covered line is always one that counts. A class no test reaches counts in full, with 0% covered.
- **A percentage is rounded down** to one decimal. 100.0% then means every line, and a limit is compared with the exact fraction.

## Which lines count

Read from the recordings in `packages/conformance/cases/coverage/` (`Tst_<name>` below). One rule explains most of them: **a line counts when the compiled code has something to run on it, and is covered when that ran.** It is not the statement's first line, and not every line of the statement.

So each part of a statement over several lines is covered as it is evaluated: the right side of `&&` and `||` and the branch of `?:` or `??` only when reached (`CovLogic`), and after a throw nothing that comes later in evaluation order, which is a call's name line (it runs after its arguments) and a variable's name line (it is stored after its value) (`CovMidway`, `CovThrow`).

### What has a line

| Source | Line that counts | Case |
| --- | --- | --- |
| Literal, variable, `.field` | Its own | `CovLines`, `CovWords` |
| Method call, `new`, `[` of a query | The method name, `new`, the `[` | `CovLines`, `CovValues` |
| Query text | Only the lines of its `:binds` | `CovLines`, `CovValues` |
| Operators and punctuation (`+`, `&&`, `=`, `instanceof`, `)`, `;`) | None | `CovLines`, `CovValues` |
| `!` | Its own, covered after its operand | `CovHeads` |
| Local declaration, with or without a value | Each variable's name | `CovLines` |
| `return`, `throw`, `break`, `continue`, `try`, `switch on`, DML verbs | The keyword | `CovWords`, `CovLines` |
| `if` | The keyword, except in `else if` | `CovHeads`, `CovWords` |
| `for` over a collection | The keyword | `CovHeads`, `CovWords` |
| `for (;;)` | No keyword line, only what is in the head | `CovLoops`, `CovWords` |
| `while` | The keyword. With the condition on a later line, it is covered only once the body has run | `CovHeads`, `CovWords` |
| `{` of a `for` or `while` body and of a `catch` block | Its own, covered when the block is entered | `CovLoops`, `CovHeads`, `CovThrow` |
| `when` | Each value, compared in source order: values after the match are not covered. `when else` has none | `CovBranches`, `CovWords` |
| Method, constructor | The name, covered when called, also when empty; `this(...)` and `super(...)` count too | `CovLines`, `CovMembers` |
| Auto property | The name, covered when read or written | `CovMembers`, `CovValues` |
| Property with written accessors | The name, covered when either runs, and what is in their bodies | `CovValues` |
| Field with a value | The name and the value's lines, covered when the class or instance is initialized | `CovMembers`, `CovValues` |

### What has none

- Comments, blank lines and every other brace; `else`, `do` and the `while` of a `do`, `catch (...)`, `finally`, `get`, `set`, `static {`, annotations and modifiers on their own line (`CovHeads`, `CovWords`, `CovMembers`).
- Class, trigger, enum and interface declarations, abstract methods, fields without a value (`CovMembers`, `CovTrigger`).
- A `System.debug(...)` statement, all of its lines. Other code on the same line still counts (`CovLines`).
- A `static final String` field whose value is one string literal, such as `'a'` or `('a')`. Other types, other expressions and instance fields count (`CovValues`, `CovWords`).
- A string literal that follows another string literal in a `+` chain, because the compiler joins them: the second line of `'a'` / `+ 'b'`. Numbers are not joined (`CovLines`, `CovValues`).
- `null` on the right of `==` or `!=` (`CovSteps`, `CovValues`).

One line counts and is never covered: the `1` of `v += 1` or `v = v + 1` on a line of its own, where `v` is an `Integer` local or parameter (`CovLines`, `CovWords`). The compiler makes it part of the increment.

The org does not do this the same way every time. In `CovSteps` it leaves the line of `v` uncovered and covers the `1`, and in `CovFolds` the same two statements give one result in one method and the other in the next. Every recorded increment has exactly one of its two lines uncovered, so the counts and the percentage agree with the org; which of the two lines is named uncovered can differ. No rule of the source tells them apart, so `CovSteps` and `CovFolds` stay in `known-gaps.json`.

### Units and runs

- Test classes and their inner classes have no lines (`CovMembers`).
- The org has no row for a class no test reaches (`Sb_CovIdle`), one with no lines for an enum it touched (`CovBranches`), and one for every trigger whether it fired or not (`CovThrow`).
- What `@TestSetup`, `@future`, queueable jobs and failing test methods ran is covered (`CovSetup`, `CovAsync`, `CovFail`).

### Not recorded

These layouts follow from the rules above until a recording says otherwise.

- `x++`, `--x` over lines: the line of `x` counts, `++` and `--` have none. `-`, `+` and `~` have none either.
- An empty `do {}` body over lines: its braces do not count.
- `continue` apart from its `;`: the keyword's line, as for `break`.
- A cast over lines: the line of the value only.
- SOSL: the line of `[` and of a bound `FIND` term. Binds inside `RETURNING` have no line of their own.
- A type before a member on an earlier line (`String` / `.valueOf(1)`): its line counts and is covered with the member.
- `when` with a type (`when Account a`): the line of the type.
- An auto property that only the platform reads, as `JSON.serialize` does: not covered.

## The command

Coverage is a flag of `test`, not a command: it is one more thing to learn from a run that happens anyway, so it goes with one method, one class, `--covering` and `--all` alike. What it reports follows what was asked:

| Run | Reports |
| --- | --- |
| `--all --coverage` | Every class and trigger of the project's own source, and the total. The units with the most uncovered lines come first: that is where a test gains most. |
| `--covering X --coverage` | X alone, with its uncovered lines. This is the question of the red-green loop: which lines of my change does no test run? |
| `Foo_Test --coverage` | The classes and triggers of the project's own source that the tests ran a line of: libraries are noise here, and `--include-packages` adds them. No total: one test class says nothing about the project's. |

- `--min-coverage <percent>` makes the run fail below a limit. It needs `--all` or `--covering`, where there is a total to compare.
- With a limit, a unit that does not parse, and so cannot be counted, fails the run and the verdict names it: the total of the rest says nothing about the project. Without a limit it is a warning.
- With a limit and no lines to cover, the report says the limit was not checked rather than that 100% meets it, and the exit code is that of the tests.
- `--lcov <file>` writes an LCOV file, which editors, Codecov, SonarQube and `genhtml` read. Napex has no viewer of its own.
- Both turn coverage on by themselves.
- Uncovered lines print as ranges of source lines (`12-15, 22`). A line that does not count, such as a comment, does not break a range.
- A method that stopped at a Gap did not run its remaining lines, and neither did a test class that crashed or did not compile. The report says how many of each there were, because its number is then too low.
- `--census` with coverage is refused: a census goes on with assumed values, so the lines it runs prove nothing (docs/adr/0039).

## How a run records it

A coverage run compiles the Apex with a probe in front of what counts, in a compiled form kept apart from the plain one, as a census run's is. A run without coverage compiles no probe and pays nothing. A probe captures only its place in the source; what was hit belongs to the run and arrives through the `Interpreter` (docs/adr/0053). A test class's result carries its hit lines as plain data, so worker threads need no shared state and the main thread adds them up.

## Considered options

- **A `napex coverage` command.** Rejected: it would repeat every flag of `test`, and run the tests a second time.
- **Coverage on every run.** Rejected: it slows the red-green loop for a number few runs are asked for.
- **Counting statements instead of lines.** More precise, and not what the org gates on.
- **An HTML report.** Rejected for now: LCOV gives one through `genhtml`, and an editor shows the lines where they are written.

## Consequences

- A new kind of statement or expression says which of its lines count, from a recording.
- Coverage is as good as the run: a class whose tests stop at Gaps shows less than the org does, and the report says so.
