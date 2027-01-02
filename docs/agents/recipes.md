# Recipes

## Every change

A compile rule goes by the skill `hunt`, and a flow by [flow.md](recipes/flow.md). Anything else:

1. **Record.** [Ask](recipes/cases.md#ask-first) the org with `npm run -s napex -- conformance ask` until the rule is clear. Keep the answers, or write the [cases](recipes/cases.md), then `npm run -s napex -- conformance record <filter>...`, all in one run. `npm run -s napex -- docs <Class.member | topic>` shows what there is to ask. Done when every value, error, null and order the change depends on has a recording or a [Gap](#gaps).
2. **Red.** `npm run -s napex -- conformance check <filter>` lists the cases that differ. Build one, then open the next.
3. **Green.** Done when that check passes, and each case that now passes is off `packages/conformance/known-gaps.json`.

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

- Flow construct: `flowGap(fr, element, feature)` or `gapElement(name, feature)` (`packages/flow/src/running/gap.ts`), raised when an interview reaches the construct, never when the flow compiles. `gapElement` and `b.gap` take the feature as a template, feature`action type ${safeToShow(type)}`: `napex gaps --shareable` prints `…` for every part that is not marked `safeToShow`. Mark only Napex's own words and names that Salesforce gives, never one a project can choose.
- Org setting: `settingOf(at.host, settings, setting)` (`packages/org/src/saving/order-of-execution/save-plan.ts`).
