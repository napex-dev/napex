# A flow element or operator

1. An element is a file in `packages/flow/src/elements/` (record elements in `elements/records/`) and a line in `elements/index.ts` that names it for its tag, with its entry in `elements/elements.test.ts`. What it needs from the program around it is in `running/host.ts`. Operators and the join of conditions live in `resources/conditions.ts`; Decisions and `running/entry.ts` (entry conditions) build on them.
2. A flow compiles once into closures (docs/explanation/design/language.md). Run state arrives through the `Frame`, never through captured variables.
3. The case's flow goes in `packages/conformance/org/main/default/flows/Sb_<Name>.flow-meta.xml`, active. Put it on its own object, or gate it on a field value, so that other cases never start it. Deploy it, then record.
