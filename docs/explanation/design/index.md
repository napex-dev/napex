# Design

Why Napex works the way it does, by topic. Each section states a decision that still holds and the reason for it. Read the page of the area you are about to change.

| Page | Decisions about |
| --- | --- |
| [Principles](principles.md) | The org as oracle, recording or Gap, private code |
| [Language](language.md) | Values, exceptions, type checking, compiling to closures, the parse cache |
| [Project](project.md) | The standard schema, source folders, namespaces, managed packages, setup records |
| [Data](data.md) | The org store, Ids, SOQL, seed data, formulas, roll-ups, JSON |
| [Saves](saves.md) | The order of execution, save plans, triggers, flows, workflow rules |
| [Tests](tests.md) | Test isolation, async jobs, the clock, `--covering`, `--census` |
| [Code coverage](coverage.md) | Which lines count, and how a run records them |
| [Access](access.md) | Object and field permissions, record sharing |
| [Component preview](preview.md) | The live org, mocks, the interface |
| [Distribution](distribution.md) | The npm package, its name, exit codes |

## Changing a decision

These pages describe the present, so edit them in the pull request that changes the behaviour: rewrite the section, and say in the pull request what was considered and rejected. Git holds the history. A new decision gets a section when it is hard to reverse, would surprise a reader, or rejected a real alternative. Anything smaller is said by a name, a type or a test: comments are not allowed in the code (`npm run check:comments`).

Code points here by page: `docs/explanation/design/saves.md`.

These pages replaced 60 numbered decision records in December 2026. The records are in the history: `git show v0.1.1:docs/adr/README.md`. A number such as `#123` in the code, a conformance case or a decision record from version 0.4.0 or before, or from the move to this repository right after it, refers to the archived private repository where Napex was first developed.
