# Flows without a trigger order run by API name

Record-triggered flows of one object and one trigger type (before-save, after-save, before-delete) run in a fixed order:

1. Flows with a trigger order of 1 to 1,000, ascending; flows with the same value by API name.
2. Flows without a trigger order, by API name.
3. Flows with a trigger order of 1,001 to 2,000, ascending; flows with the same value by API name.

The recorded case `cases/triggers/026-flow-trigger-order` pins groups 1 and 3 and where group 2 sits between them. It does so with one flow in group 2, because that is all a recording can pin: the org orders the flows without a trigger order by **activation date** (the order they were last activated in), and a `.flow-meta.xml` file does not hold it. Napex orders them by API name instead. This is a known difference from the org and the one place the order of execution knowingly departs from a recording (ADR 0022).

A flow whose order matters gets a trigger order. Two flows without one that depend on each other behave as in the org only when their API names happen to match their activation dates.

The order lives in the Flow runner (`packages/flow/src/flow-runner/order.ts`), which sorts the flows a phase hands it by the trigger order each definition holds. The trigger order is the `<triggerOrder>` element of the flow, not of its `<start>` (the org rejects it there). The save phases keep passing the object's flows by API name and do not order anything.

## Considered options

- **Order the flows without a trigger order by the order their files are read.** Rejected: it depends on the file system and on package folder order, and changes between machines.
- **Take an activation date from a file's modified time or from git.** Rejected: neither is the org's activation date, and a result that looks like the org's order but is not is worse than a stated rule (ADR 0022).
- **Refuse to run an object with two flows of the same phase and no trigger order.** Rejected: it would stop most real objects, and the order rarely matters.
- **Order in the mirror, so the object's `recordFlows` list is already in run order.** Rejected: the runtime test for the API-name rule then could not reach it through the runtime entry point, and a Flow.Interview start has no such list.

## Consequences

- A test cannot fail locally for a wrong order of flows without a trigger order that the org gets right by activation date, and the reverse. `napex gaps` and `check` do not report it.
- The Flow runner owns the order, so a later phase (after-save flows, #110) gets it by calling `runRecordFlows`.
