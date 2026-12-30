# Cases

`npm run -s napex -- conformance new <area> <slug>` writes a stub with the next free number in `packages/conformance/cases/<area>/` and prints its path.

- Print each value the case depends on with `System.debug`, one per line, and cover the edges: null, empty, the error message.
- Put many runtime questions in one script, each with its exception caught so that the next one runs.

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
