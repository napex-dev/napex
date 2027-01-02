# A run loads what its source names, and the rest when it first needs it

## Context

Parsing is the main cost, and Apex, flows and the platform reach code no source names: a class by a name put together at run time, a trigger of an object that only a flow or a conversion saves. A run of a project once predicted them from strings, custom metadata records and flows, and silently skipped the triggers the prediction missed.

## Decision

A run loads, before it starts, the classes its source names by identifier and the triggers of the objects so named. The runtime asks for anything else when it first needs it: the triggers of an object at its first save, a class at the first lookup of its name. A unit that does not compile fails what needs it and nothing else. Making every trigger a root instead was measured and rejected: on NPSP a one-line script took over half as long again and a cold test run about a tenth longer.

## Consequences

A unit loaded late is checked against what is already loaded, and every way the runtime finds a class by a name it was given must go through `lookupClass`, or the class reads as absent. A preview of a live org loads the same way, so a broken trigger shows when a save reaches it.

## In the code

- `packages/project/src/live/live-mock.ts`, `calloutMockClasses`: `Outer.Inner` names, sorted. A test class's mock counts, a private inner one too.
- `packages/project/src/live/live-mock.ts`, `calloutMockClasses`: Parsing is the cost: only a source that could implement the interface, or extend a class that does.
- `packages/project/src/open/source/comments-blanked.ts`, `PARTS`: One pass, so `//` inside a string is not taken for a comment, nor `'` inside a comment for a string.
- `packages/project/src/run/reach.ts`, `classesNamed`: The classes a word can name: the project's, and each package's class of that name (`lib.Name`), since which one the code means depends on where it is read.
- `packages/project/src/run/reach.ts`, `reachable`: Classes and triggers the root class can reach by name. An over-approximation: a name in a local variable that happens to match a class pulls the class in.
- `packages/project/src/run/reach.ts`, `objectOfTrigger`: The object a trigger is on, lowercase. A trigger the parser rejects still names it in its first line.
- `packages/project/src/run/reach.ts`, `namesOfTriggerObject`: The names code and a save may give that object: with and without the namespace of the trigger's package, or the project's own (case namespaced/002). The project's schema names its objects by the same rule, `spellingsWithin`.
- `packages/project/src/run/reach.ts`, `classesInTestFor`: A class that `testFor` names is loaded as one the code names, since in the org one that does not compile takes the test class along. A trigger is not: the checker asks `ProjectNames` whether the project holds it (cases compile/314, compile/315).
- `packages/project/src/run/reach.ts`, `unitsWhenNeeded`: A unit asked for later brings the classes it names and no triggers: those are asked for when their object is saved. A class that brought them would fail on a broken one only when no earlier method had loaded it, and a test method would answer by which ran before it.
- `packages/project/src/run/reach.ts`, `namedOutsideCode`: `gaps` runs nothing, so it follows what a run would find while running, as far as a literal names it.
- `packages/project/src/run/reach.ts`, `neighboursOf`: Looked up once per unit, in the order the unit names them, which is the order classes load in.
- `packages/project/src/run/reach.ts`, `identifiersOf`: A unit is scanned once: every test class of a run reaches much the same units.
- `packages/project/src/open/source/sources.ts`, `Project.classes`: Lowercase class name → class. Namespaced classes are also under "ns.name".
- `packages/project/src/open/source/sources.ts`, `loadSources.held`: A library's class takes the bare name only when no other namespace's class has it.
- `packages/project/src/open/source/sources.ts`, `lazyClass`: A class whose parse happens on first use of `decl` or `parseError`: most runs reach a fraction of the project, and reachability reads only the source text.
- `packages/project/src/open/user-classes.ts`, `userClasses`: Every parsed class of the project as user classes, keyed as the runtime keys them; a namespaced class also answers to "ns.Name". One object per source class, so identity-based checks (subtypes) hold across keys.
