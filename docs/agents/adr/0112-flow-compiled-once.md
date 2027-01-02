# A flow definition compiles once into closures that hold no run state

## Context

Every test run of a session shares the compiled form of a flow.

## Decision

Run state arrives in a Frame. Element targets are linked when compiling finishes, slots are given on first use, and the flows a subflow name resolved to are recorded and checked on reuse. An unbuilt construct compiles to a Gap that is raised only when reached.

A flow reference resolves to one flow resource in one place, from the definition alone. Resolving never gives a slot: a reader asks for the slot once it knows the kind. When a lookup by name could give a slot, a name that stood for nothing readable got an empty one, so a read of it was a silent null, and a stored output read as null when an element compiled earlier had named its element bare (#425).

## Consequences

A closure that captures a run value leaks between tests. The order in which elements compile changes no answer. An org refuses a flow in which two resources share a name, so no kind has precedence over another. A new element is a file in elements/ and a line in elements/index.ts.

## In the code

- `packages/flow/src/elements/index.ts`: A file here exports `compileX(b, el): Element`, and its line names it for the element's tag, which `compiledFlow` looks up.
- `packages/flow/src/running/flow-runner.ts`, `FlowRunner`: The Flow runner: the project's active flows by lowercase API name, and the entry points that run them. A flow's compiled form hangs off its definition (running/compile.ts), not off a runner, so a session's runners share it.
- `packages/flow/src/resources/flow-reference.ts`, `resolveReference`: What a written name stands for and the path that is left, as written. Each reader and writer starts here and states the kinds it stops at; the origin, the object type and one record or many stay with them, because those differ by recorded behaviour.
- `packages/flow/src/resources/resource-slot.ts`, `slotHolding`: The slot of a resource whose kind is known, and none for a kind that a run holds nothing of.
- `packages/flow/src/running/compiled.ts`, `Build.slotOf`: The slot of a name an element makes (the automatic output of Get Records, a loop's item, its position): given on first use, so elements compile in any order.
- `packages/flow/src/running/compiled.ts`, `Build.outputSlots`: The outputs of an element that a reference reads, by name, with their slots. Complete once the flow has compiled, so read it when a run performs.
- `packages/flow/src/running/compiled.ts`, `Build.link`: The follower of an element, from its `connector` (or `defaultConnector`) child: a function returning the element to go on with, or null where the flow ends there. The target is looked up when the flow finishes compiling, so a connector may point forward or back.
- `packages/flow/src/running/compiled.ts`, `Build.resolveFlow`: The active flow of this name in the project, or undefined; the compiled form records it, so it is compiled again where the name later resolves to another flow.
- `packages/flow/src/running/compile.ts`, `compiled`: Compiled forms by definition: shared by every run of the session, never holding run state (rule 1 and 2).
- `packages/flow/src/running/compile.ts`, `compiledFlow`: The compiled form of a flow, built on its first use. A construct the runner has not built compiles to a gap that is raised only when reached.
- `packages/flow/src/running/compiled.ts`, `Frame`: The state of one flow interview. A compiled form never holds one (docs/explanation/design/language.md rule 2): it arrives as the argument of every closure, so one compiled flow serves every run.
- `packages/flow/src/running/compiled.ts`, `CompiledFlow.bindings`: The flows this one's subflow elements resolved their names to, by lowercase name; undefined for a name with no flow (docs/explanation/design/language.md rule 4).
- `packages/flow/src/running/gap.ts`, `gapElement`: An element that raises its gap when an interview reaches it, and never when it is only compiled.
- `packages/flow/src/elements/subflow.ts`, `compileSubflow`: The flow's name is resolved when the element is compiled and recorded in the compiled form (rule 4). A name with no flow in the source, a fault connector, and automatic output storage beside output assignments raise their gap when the element runs.
