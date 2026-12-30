# A flow element or operator

1. An element is a file in `packages/flow/src/elements/` (record elements in `elements/records/`) and a line in `elements/index.ts` that names it for its tag, with its entry in `elements/elements.test.ts`. What it needs from the program around it is in `running/host.ts`. Operators and the join of conditions live in `resources/conditions.ts`; Decisions and `running/entry.ts` (entry conditions) build on them.
2. A flow compiles once into closures (docs/explanation/design/language.md). Run state arrives through the `Frame`, never through captured variables.
3. What the org does is asked [in bulk](#ask-in-bulk), and those answers are the recording. A flow that has to stay in the org, such as one that suites or script cases start, is written by the flow generator below: put it on its own object, or gate it on a field value, so that other cases never start it. Deploy it, then record.

## Ask in bulk

`npm run -s flow-hunt` asks the orgs of the pool hundreds of questions at once, runs the same questions through Napex and shows where the two differ. A question is one small flow and one piece of Apex that runs it. The org keeps nothing.

1. **See what is known**: `npm run -s flow-hunt -- compare <ticket>` groups the differences by cause. `show <ticket> <question>` prints one question whole.
2. **Write what is missing** in `packages/conformance/src/flow-hunt/questions/`, one file for each subject, on the model of `loops.ts`. `ask` names a flow, its parts and its runs; `on` makes it one that a save starts, gated on a field value that holds the flow's own name; `child` is a flow another one calls; `needs` names Apex classes and metadata. List every combination with loops: each value, null, empty, the wrong type, caught and not. One question to a flow, because one error hides the next.
3. **Ask**: `npm run -s flow-hunt -- ask <ticket>`, as a background command. It asks only what no org has answered, and an answer is kept from the moment it arrives. `the org refuses` under the table is either an answer, such as an operator a type does not take, or a malformed question: fix the malformed ones and ask again.
4. **State the rule** in one to five sentences that explain every answer of the ticket, those that already match and the refusals too. `show` gives the answers whole. An answer it does not explain is a question you have not asked: back to step 2.
5. **Build** that rule, not its cases, and compare again: it needs no org and takes seconds. A condition that names one value or one question of the hunt is a case.
6. **Prove it** on questions nobody has seen: when the build is done, add runs and flows with other values, types, fields and objects, `ask`, and read the first score before you change any code. A new difference means the rule was too narrow: restate it, build, and prove it again with other new questions.
7. **Keep**: `npm run -s flow-hunt -- keep <ticket>` writes the answers to `packages/conformance/flow-answers/`, with the questions still open. The tests hold Napex to both. After a fix, `npm run -s flow-hunt -- settle` takes off what got better, in every ticket, and names what got worse.

An answer in `flow-answers/` is never edited by hand. A run that was stopped leaves flows in the pool: `npm run -s flow-hunt -- clean`.

## Write a flow

Every flow comes from the generator, `npm run -s flow`. You write a **spec**, a typed object in `.flows/<name>.ts` (git ignores the folder; the flow file it writes is what you commit). Where the generator falls short, [extend it](#extend-the-generator): XML by hand or a script of your own helps only you. One flow can answer many questions: `each` makes a part for every question (a plain `.map` loses the literal types), and `route` picks its first element by a mode.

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

What you miss, the next agent misses too. So fix the generator itself, in `packages/conformance/src/flows/` and `scripts/flow.ts`, then write your flow with it:

| What falls short | Where it goes |
| --- | --- |
| The org refused what `check` passed, and the flow alone could have told | a rule in `flow-problems.ts` |
| `check` refuses what the org accepts | the rule in `flow-problems.ts`, or `wsdl.ts` when it says a field is required |
| The same parts written again for each question | a helper in `flow-spec.ts`, exported from `index.ts` |
| A field every flow needs and the org demands | filled in by `flow-xml.ts` |
| `about` or `read` leaves out what you had to look up elsewhere | `about.ts` or `flow-text.ts` |
| An element, field or value of a newer API version | generated: `scripts/build-flow-format.ts <alias>` writes `flow-format.json` and `flow-types.ts` |
| A command or a flag | `scripts/flow.ts`, with its line in `USAGE` |

A rule of `check` needs the org's answer first, as every rule here does: `deploy` or `check --org` shows the refusal, and the rule explains it for all flows, not only yours. When `check` itself stands in the way of asking, change the rule first and let `check --org` confirm it.

Done when `flows.test.ts` has a test of the change, `npx vitest run packages/conformance/src/flows` passes (it holds every flow of the conformance org to the rules), and the change is a commit of its own in your pull request. A new helper also gets a line in "Write a flow".
