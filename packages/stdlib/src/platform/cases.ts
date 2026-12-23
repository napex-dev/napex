// Platform layer, family Case: a new Case without BusinessHoursId gets the org's default BusinessHours, before the required check (docs/explanation/design/saves.md, issue #266).
//
// | Behaviour                                                                    | Phase                   | Org setting | Case    | Documentation                           |
// | ---------------------------------------------------------------------------- | ----------------------- | ----------- | ------- | --------------------------------------- |
// | BusinessHoursId is the default BusinessHours row (IsDefault) when not set (*) | before customValidation | none        | dml/302-case-save-verbs | object_reference: Case, BusinessHoursId |
// | Update, delete and undelete                                                  | standard plan           | none        | dml/302-case-save-verbs | (the recording shows nothing special)   |
//
// (*) The conformance scratch org has no Case.BusinessHoursId (the field comes with Entitlement Management or Service Cloud features), so dml/302
// records the verbs only and the default fill rests on a report from a real org, not a recording.
// Without a default BusinessHours row in the run the field is left alone and the required check refuses the row as it always did.

import { findField, string } from '@napex/plugin-api';
import { sobject } from '../order-of-execution/rows.ts';
import { STANDARD, type PlatformFamily } from '../order-of-execution/save-plan.ts';
import { liveRows, type Phase } from '../order-of-execution/types.ts';

/** The plan probe: a Case inserted, updated, deleted and undeleted in the scratch org. */
const PROBE = 'dml/302-case-save-verbs.apex';

/** A new row that names no BusinessHoursId is saved with the default BusinessHours row, if the run has one. */
const fillBusinessHours: Phase = (at) => {
  const field = findField(at.describe, 'BusinessHoursId');
  const hours = at.ctx.sobject('BusinessHours');
  if (!field || !hours) return;
  const standard = at.store.records.rowsOf(hours).find((r) => r.fields.get('isdefault')?.value?.t === 'Boolean' && r.fields.get('isdefault')!.value!.v);
  if (!standard) return;
  for (const row of liveRows(at)) {
    const s = sobject(row.incoming!);
    const held = s.fields.get('businesshoursid')?.value;
    if (held === undefined || held === null) s.fields.set('businesshoursid', { name: field.name, value: string(standard.id) });
  }
};

const plain = { plain: PROBE };

export const cases: PlatformFamily = {
  family: 'Case',
  objects: [{ object: 'Case', plans: { insert: STANDARD.before('customValidation', fillBusinessHours, { touches: ['BusinessHoursId'] }).pinnedBy(PROBE), update: plain, delete: plain, undelete: plain } }],
};
