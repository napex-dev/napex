# Recipes

## Every change

1. **Record.** Write the [cases](recipes/cases.md) and record them in one run: `npm run -s napex -- conformance record <filter>...`, where a filter is a part of the case path. `npm run -s napex -- docs <Class.member | topic>` helps you see what to ask. What cannot be recorded raises a [Gap](#gaps).
2. **Red.** `npm run -s napex -- conformance check <filter>` lists the cases that differ. Build one, then open the next.
3. **Green.** The same check passes, and so does `npx vitest run <path>`. Take each case that now passes off `packages/conformance/known-gaps.json`.

A compile rule goes by the skill `hunt`, and a flow by [flow.md](recipes/flow.md).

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
