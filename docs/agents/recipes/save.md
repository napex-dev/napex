# What the platform does on a save

Fills, refusals and records the platform creates belong to a save plan of an object family, in the platform layer (docs/explanation/design/saves.md). The model to copy is `packages/org/src/saving/objects/content-version.ts`.

1. Find the object's family among the files of `packages/org/src/saving/objects/`. A new family is a new file there plus one line in the `PLATFORM` list in `objects/index.ts`.
2. A plan is the standard plan plus differences: `STANDARD.before('<phase>', fn, { touches: [...] }).after(...).pinnedBy(PROBE)`. The phases are `standardPlan` in `phases/names.ts`: `systemValidation`, `copies`, `beforeSaveFlows`, `beforeTriggers`, `customValidation`, `deleteRestrictions`, `duplicateRules`, `write`, `afterTriggers`, ..., `afterSaveFlows`, `parentSave`, `commit`.
3. Records the plan makes go in `created: [{ object, by, plans }]`.
4. Add a row to the behaviour table at the top of the family's file.
5. A behaviour that every object has belongs to its phase module in `packages/org/src/saving/phases/`, not to a family. A general check goes in `saving/checks/`, called by the phase that needs it.

A refusal is `failRow` with the status code, text and fields the recording shows, in the phase where the recording puts it among the triggers (no recording: a [Gap](../recipes.md#gaps)):

```ts
const refuseName: Phase = (at) => {
  for (const row of liveRows(at)) if (text(sobject(row.incoming!).fields, 'Name') === 'x') failRow(at, row, [{ code: '<STATUS_CODE>', message: '<recorded text>', fields: ['Name'] }]);
};
// STANDARD.before('write', refuseName, { touches: [] })
```

For a unit test, copy `packages/org/src/saving/email/platform-email.test.ts`: it runs phases on a bare attempt.
