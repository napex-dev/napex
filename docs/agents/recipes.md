# Recipes

## Every change

1. **List what to record.** `npm run -s napex -- docs <Class.member | topic>` prints what Salesforce's guides say: it tells what to ask, and is not evidence. (No index yet: `npm run -s napex -- docs build`.) For a compile rule whose inputs can be listed, use the skill `hunt` instead of steps 1 to 3. How a flow behaves is asked in bulk instead: [flow.md](recipes/flow.md#ask-in-bulk). Done when you have every value, error, null and order the change depends on.
2. **Record.** Write the [cases](recipes/cases.md) and record them all in one run: `npm run -s ticket -- record`. It records every case this worktree adds or changes and prints the ones that differ. Done when every case has its `*.expected.json`, and what cannot be recorded raises a [Gap](#gaps).
3. **Red.** `npm run -s ticket -- red` lists the cases that differ. Open one case with its recording, build it, then open the next.
4. **Build** by the one recipe below that fits.
5. **Green.** `npm run -s ticket -- green` ends in `green`: it runs that check, the typecheck and the tests of the changed code, and names each case to take off `packages/conformance/known-gaps.json`.

## The recipe for your change

| You change | Read |
| --- | --- |
| A native class or method (`System`, `Database`, `String`...) | [native-class.md](recipes/native-class.md) |
| What the platform does on a save | [save.md](recipes/save.md) |
| A flow element or operator | [flow.md](recipes/flow.md) |
| Apex syntax, types or statements | [language.md](recipes/language.md) |
| Many Gaps of one project, or an issue from its run | [project.md](recipes/project.md) |

| You record | Read |
| --- | --- |
| Any case | [cases.md](recipes/cases.md) |
| A UI API case | [ui-api-cases.md](recipes/ui-api-cases.md) |
| What only a browser shows | [browser-probe.md](recipes/browser-probe.md) |
| Something that needs new metadata in the org | [scratch-org.md](recipes/scratch-org.md) |

Running the suites or the yardstick: [suites.md](recipes/suites.md).

## Gaps

`throw new NotImplementedError('<feature>', ctx.loc)`, with the feature named as a user would search for it. A path without a recording raises it even where a default value looks right.

- Flow construct: `flowGap(fr, element, feature)` or `gapElement(name, feature)` (`packages/flow/src/running/gap.ts`), raised when an interview reaches the construct, never when the flow compiles.
- Org setting: `settingOf(at.host, settings, setting)` (`packages/org/src/saving/order-of-execution/save-plan.ts`).
