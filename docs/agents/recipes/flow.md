# A flow element or operator

1. An element is a file in `packages/flow/src/elements/` (record elements in `elements/records/`) and a line in `elements/index.ts` that names it for its tag, with its entry in `elements/elements.test.ts`. What it needs from the program around it is in `running/host.ts`. Operators and the join of conditions live in `resources/conditions.ts`; Decisions and `running/entry.ts` (entry conditions) build on them.
2. A flow compiles once into closures (docs/explanation/design/language.md). Run state arrives through the `Frame`, never through captured variables.
3. What the org does is asked [in bulk](#ask-in-bulk), and those answers are the recording. A flow that has to stay in the org, such as one that suites or script cases start, is written by the flow generator below: put it on its own object, or gate it on a field value, so that other cases never start it. Deploy it, then record.

## Ask in bulk

`npm run -s flow-hunt` asks the pool's orgs hundreds of questions at once and compares their answers with Napex's; run it bare for its commands. A question is one small flow and one piece of Apex that runs it. You **hunt for the rule**: the differences lead to it, and the answers prove it.

1. **Compare** the ticket to see what is known. Done when you know which lines under "Done when" of the issue have no question yet.
2. **Write the missing questions** in `packages/conformance/src/flow-hunt/questions/`, one file for each subject, on the model of `loops.ts`. The helpers are in `ask.ts` beside it. Fill every combination with loops: each value, null, empty, the wrong type, caught and not. One question to a flow, because one error hides the next. A flow that a save starts is gated on a field value that holds its own name, so that it starts for no other question. Done when each input of the rule is a loop.
3. **Ask**, as a background command. A refusal is an answer when the org refuses the thing you asked about, and a malformed question when it refuses anything else. Done when nothing is unasked or malformed.
4. **State the rule** in one to five sentences. Done when it explains every answer: the differences, the matches and the refusals. An answer it leaves out is an input you have not mapped: back to step 2.
5. **Build the rule.** Its conditions speak of types, operators and states; one that names a single recorded value fits a case, not the rule. Compare after each change, which needs no org. Done when each difference left has a named cause.
6. **Prove it on held-out questions**, written after the build with values, types, fields and objects the ticket has not used. The first score is the honest one. A wrong answer means the rule was too narrow: back to step 4, then prove it on other held-out questions. Done when a first score has no wrong answer and each Gap in it is named.
7. **Keep** the ticket's answers, then **settle** the others. Done when `settle` names nothing that got worse.

`packages/conformance/flow-answers/` holds the recordings, and changes only through `keep` and `settle`.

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
