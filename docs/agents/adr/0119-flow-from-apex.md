# Flows started from Apex follow what the org accepts, not what a run would need

## Context

The org starts Draft and Obsolete flows, ignores unknown inputs, runs a record-triggered flow without $Record and refuses to deploy some subflows.

## Decision

Flow.Interview does the same, and one Flow.Interview class exists per flow of the project.

## Consequences

Filtering by status or rejecting unknown inputs would break tests that pass in the org.

## In the code

- `packages/flow/src/running/interview.ts`, `newInterview`: A new interview of the flow of this name, or undefined where the project has no flow of it. A Draft or Obsolete flow counts: it starts in the org (case core/044).
- `packages/flow/src/running/interview.ts`, `isLocalNamespace`: `createInterview(namespace, name, inputs)` finds the project's own flows for a null, empty or blank namespace, and no flow for one the project has nothing of, which the org refuses as `Invalid type: namespace.name` (case core/208). The flows of a namespace the project does have, its own or a package's, are unrecorded: a gap (Gap `Flow.Interview.createInterview in the namespace <namespace>`).
- `packages/apex/classes/src/flows/flow-interview.ts`, `createInterview`: A null name is refused before the flow is looked up, a null input map after it, so an unknown flow with a null map is `Invalid type` (case core/208).
- `packages/flow/src/running/frame.ts`, `interviewFrame`: A name the flow does not declare as input is ignored, as the org does (case core/035).
- `packages/flow/src/running/interview.ts`, `refuseStart`: What `start()` does with a flow of its process type. An autolaunched flow runs, a record-triggered one too, with no `$Record` and its entry conditions not read (case dml/231). A screen flow refuses with the org's FlowException (case dml/231). Any other type is unrecorded: a gap (Gap `Flow.Interview of the process type <type>`).
- `packages/flow/src/running/interview.ts`, `interviewTypes`: One class `Flow.Interview.<Name>` per flow, so `new Flow.Interview.<Name>(inputs)` and its typed output properties resolve; a name the project has no flow of does not (a compile problem, as in the org).
- `packages/flow/src/resources/references.ts`, `compileWrite`: A record variable is copied on write: Assign, Add and Subtract on a field put a copy in the variable, so the caller's record never changes. A record output the flow did not write is the caller's very instance (`===`), and what Apex changes on it after `createInterview` or after `start()` shows through (case dml/1184, listed in known-gaps.json for its lists, loops and Create Records). A variable with no record gets one from Add and Subtract, and from Assign to a number field (case core/224); Assign to a field of another type is unrecorded: a gap (Gap `assignment to <variable>.<field>`).
- `packages/flow/src/resources/calculation.ts`, `compileCalculation`: Add and Subtract count a null number as 0 and a null date as the running user's today, and round the result half up to the scale of what holds it, where Assign does not round; the days added to a date are cut to whole ones, and a null number of days writes nothing. The sum is exact, not a Double's: 10 plus 1.255 is 11.26 (cases core/223, tests/Tst_FlowNullDate). A Currency field keeps a sum within its scale as it is, so 10 plus 3 is 13 and 99999999.99 plus 0.01 is 100000000.00; a null counts as 0.0, and a rounded sum is written as a Double is (case core/224). A field of `$Record` or of another type (Gap `assignment operator <operator> on <target>`) and a variable with no scale (Gap `assignment operator <operator> on <variable>, a number with no scale`) are unrecorded.
- `packages/flow/src/elements/subflow.ts`, `compileSubflow.run`: The org refuses to deploy a flow whose Subflow element points at a screen flow or at a record-triggered flow (dml/231): a project with one is not a project of the org.
- `packages/flow/src/running/variable-start.ts`, `startVariables.defaultOf`: A text default is merged only when the whole of it is one `{!name}`, in any order of declaration; `a{!b}` and `{!a}|` stay as written, `{!a}{!b}` and a cycle start as null, and a text template named so is not merged itself (cases core/210-213).
- `packages/flow/src/running/variable-start.ts`, `link`: A default that names another variable or a field of `$Record` is no start value: the variable reads it each time, so it follows a later change of what it names, until something writes the variable. A getter on the frame's slot does this, so no reader or writer of a slot knows of it, and a variable met again while it is read is null, so a cycle reads null until one of it is written (cases core/222, dml/1160). Only a text variable, a before-save or after-save flow that is not for a delete, and the recorded field types take a field; the rest is a Gap.
- `packages/flow/src/running/variable-start.ts`, `givenNumber`: A given Integer or Long arrives as the org converts it through a Double: 9 is 9.0 and 10000000 is 1.0E+7, at any scale of the variable (case core/214).
- `packages/flow/src/running/variable-start.ts`, `handedNumber`: A given Decimal keeps its scale inside the flow, so assigning 3 to a field writes 3 (case core/224); a number variable is handed back as a Double is written, 3.0 (cases core/214, 223).
- `packages/flow/src/resources/field-write.ts`, `dayOf`: A Datetime given to a Date variable or field is its day in GMT, from an assignment, a parent flow or an element; only an input from Apex takes the day in the running user's zone (cases dml/1162, 1163, 1167, 1168).
- `packages/flow/src/resources/field-write.ts`, `wholeOf`: A whole number written to a whole number field becomes an Integer (case dml/1184). A fraction is unrecorded: a gap (Gap `a flow that writes the number <number> to the whole number field <field>`).
- `packages/apex/classes/src/flows/flow-interview.ts`, `getVariableValue`: A Date variable is handed back as a Datetime at midnight GMT (case core/214, 215).
