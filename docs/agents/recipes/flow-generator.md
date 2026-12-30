# Write a flow

Every flow comes from the generator, `npm run -s flow`. You write a **spec**, a typed object in `.flows/<name>.ts` (git ignores the folder; the flow file it writes is what you commit). Where the generator falls short, [extend it](#extend-the-generator). One flow can answer many questions: `each` makes a part for every question (a plain `.map` loses the literal types), and `route` picks its first element by a mode.

```ts
import { each, flow, ref, route } from '@napex/conformance/flows';

const operators = ['Contains', 'StartsWith', 'EndsWith'] as const;

export default flow(
  'Sb_Text_Tests',
  {
    start: { connector: 'Which' },
    variables: [
      { name: 'vMode', dataType: 'String', isInput: true },
      { name: 'vText', dataType: 'String', isInput: true },
      { name: 'vPart', dataType: 'String', isInput: true },
      { name: 'vOut', dataType: 'String', isOutput: true },
    ],
    decisions: [route('Which', 'vMode', Object.fromEntries(operators.map((o) => [o, `Ask_${o}`])))],
  },
  ...each(operators, (operator) => ({
    decisions: [
      {
        name: `Ask_${operator}`,
        rules: [{ name: `Yes_${operator}`, conditionLogic: 'and', conditions: [{ leftValueReference: 'vText', operator, rightValue: ref('vPart') }], connector: `Set_${operator}` }],
      },
    ],
    assignments: [{ name: `Set_${operator}`, assignmentItems: [{ assignToReference: 'vOut', operator: 'Assign', value: 'yes' }] }],
  })),
);
```

1. **Look up** what you need: `npm run -s flow -- about` lists the elements, and `about recordLookups`, `about FlowRecordFilter`, `about StartsWith` explain one: its fields, their values, how many of 434 real flows use each, and flows here that show it. `npm run -s flow -- read <flow>` prints an existing flow as a spec.
2. **Check**: `npm run -s flow -- check .flows/<name>.ts --org`. Types, names and references are checked here first; then a scratch org answers for every flow of the spec in one check-only deploy.
3. **Deploy**: `npm run -s flow -- deploy .flows/<name>.ts` writes the flow file and deploys it to every org of the pool. It refuses to change a flow that is on main. New objects and fields go first, by [scratch-org.md](scratch-org.md).

What a spec leaves to the generator: the order of fields and elements, the layout, a `label` like the name, the label of a default outcome, API version 62.0, `AutoLaunchedFlow` and `Active`. A value is a literal (`'text'`, `3`, `true`) or `ref('Name')`; `{ numberValue: '3.00' }` keeps its zeros and `{ dateValue: '2026-01-31' }` is a date. A connector is the next element's name.

## Extend the generator

Where the generator falls short, fix it in `packages/conformance/src/flows/` with a test in `flows.test.ts`, as a commit of its own. A new rule in `flow-problems.ts` needs an org's refusal first (`check --org`). For a newer API version, `scripts/build-flow-format.ts <alias>` writes `flow-format.json` and `flow-types.ts`.
