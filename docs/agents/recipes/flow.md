# A flow element or operator

1. An element is a file in `packages/flow/src/elements/` (record elements in `elements/records/`) and a line in `elements/index.ts` that names it for its tag, with its entry in `elements/elements.test.ts`. What it needs from the program around it is in `running/host.ts`. Operators and the join of conditions live in `resources/conditions.ts`; Decisions and `running/entry.ts` (entry conditions) build on them.
2. A flow compiles once into closures (docs/explanation/design/language.md). Run state arrives through the `Frame`, never through captured variables.
3. What the org does is asked [in bulk](#ask-in-bulk), and those answers are the recording. Only a flow that has to stay in the org, such as one a script case starts, is written with the [flow generator](flow-generator.md): put it on its own object, or gate it on a field value, so that other cases never start it.

## Ask in bulk

`npm run -s flow-hunt` asks the pool's orgs hundreds of questions at once and compares their answers with Napex's; run it bare for its commands. A question is one small flow and one piece of Apex that runs it.

1. **Compare** the ticket: most have their answers already. Write questions only for a line of the ticket's "Done when" that has none, in `packages/conformance/src/flow-hunt/questions/` on the model of `loops.ts`, and **ask** them in one run. One question to a flow, because one error hides the next. A flow that a save starts is gated on a field value that holds its own name. Done when each line of "Done when" has its answers.
2. **State the rule** in one to five sentences, and build it. Its conditions speak of types, operators and states; one that names a recorded value fits a case. Done when it explains every answer, and each difference left has a named cause.
3. **Prove** it on one set of new questions about the same "Done when", with other values, types and objects, and repair the rule once. Done when each difference left is a Gap with an issue of its own.
4. **Keep** the ticket's answers, then **settle** the others. Done when `settle` names nothing that got worse.

`packages/conformance/flow-answers/` changes only through `keep` and `settle`.
