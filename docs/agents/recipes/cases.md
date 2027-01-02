# Cases

## Ask first

`conformance ask` gives an org's answers in seconds, with Napex's answer beside each that differs. It writes no file. Ask until the rule is clear, then keep what shows it.

```
npm run -s napex -- conformance ask - --with n='null | -1 | 0 | 99' <<'APEX'
'abc'.left($n)
'abc'.right($n)
Account a = new Account(Name = 'x'); insert a; System.debug(a.Id != null);
APEX
```

- A line is a question: an expression, whose value is shown, or statements, which show their own with `System.debug`. Put `---` lines between questions of several lines.
- `--with` fills `$name` with each of its values, in every combination. Ask hundreds at once: one call to the org holds 60.
- Each question has its own answer: a value, an exception, a compile error, or what stops the transaction. What it writes is rolled back.
- `--setup '<apex>'` goes before the questions, for a class or variable they share.
- `--keep <area>/<slug>` writes the questions as a case and records it. It names the ones that need a case of their own.

Write a case by hand for what `ask` does not reach: a test class, several transactions, async jobs, triggers, or classes of a suite.

## Writing one

`npm run -s napex -- conformance new <area> <slug>` writes a stub with the next free number in `packages/conformance/cases/<area>/` and prints its path.

- Print each value the case depends on with `System.debug`, one per line, and cover the edges: null, empty, the error message.
- Put many runtime questions in one script, each with its exception caught so that the next one runs.
- Record them in one run, with every filter in one command. A run deploys only the classes its cases name, and a long run uses several orgs.

| Kind | File | Good to know |
| --- | --- | --- |
| Script | `NNN-name.apex` | Anonymous Apex. Classes and triggers it needs go in the area's `classes/` |
| Several transactions | the same, with `// next transaction` lines | Each part is committed, and the async jobs it queued run after it. `// next transaction after 8 seconds` waits first |
| Compile | `compile/NNN-name.compile.cls` | Classes between `// next class` lines; `// apiVersion: 66.0` sets the version of one. Many mistakes in one class, one a method. A syntax error or a missing interface method hides the others, so it gets its own class. Class names start with `Sb_` |
| Test class | `tests/Tst_Name.cls` | Outcome per method |
| UI API | `uiapi/NNN-name.uiapi.json` | [ui-api-cases.md](ui-api-cases.md) |
| Coverage | `coverage/Tst_Name.cls` | `// coverage` line at the top, the code under test in `classes/` |

An org variant or a switched setting is a `// variant:` or `// switch:` line at the top; a variant also records with `--target-org <alias>` ([scratch-org.md](scratch-org.md)). Every org has the managed package Async Lib (`btcdev`), for what code sees of a package from outside.

**Two cases with one number** after a merge: `git mv` the later case and its recording to the next free number, and repoint what cites it. `packages/conformance/src/numbering.test.ts` names both files.

**No org to record in:** put the script in an issue and leave it out of the commit, because an unrecorded case fails `check:conformance`.
