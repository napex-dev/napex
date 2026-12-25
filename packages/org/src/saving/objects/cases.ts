// Platform layer, family Case: what an owner change leaves behind, and the business hours the org gives a new Case, a read of which is a Gap (docs/explanation/design/saves.md).
//
// | Behaviour                                                                              | Phase                   | Org setting | Case                       | Documentation                           |
// | -------------------------------------------------------------------------------------- | ----------------------- | ----------- | -------------------------- | --------------------------------------- |
// | A new Case without BusinessHoursId: a read of it, where the run has a default, is a Gap | before customValidation | none        | dml/302-case-save-verbs    | object_reference: Case, BusinessHoursId |
// | A Case that changes owner keeps who owned it, who may still delete it                  | after write             | none        | tests/Tst_ReadWriteTransfer | none                                   |
// | Delete and undelete                                                                    | standard plan           | none        | dml/302-case-save-verbs    | none                                    |
//
// No conformance org has Case.BusinessHoursId (the field comes with Entitlement Management or Service Cloud), so what the org fills cannot be recorded.

import { findField } from '@napex/apex-model';
import { noteFormerOwner } from '../../access/index.ts';
import { stringField, UNHELD } from '../../records/index.ts';
import { sobject } from '../order-of-execution/rows.ts';
import { STANDARD, type PlatformFamily } from '../order-of-execution/save-plan.ts';
import { liveRows, type Phase } from '../order-of-execution/types.ts';

const PROBE = 'dml/302-case-save-verbs.apex';
const TRANSFER = 'tests/Tst_ReadWriteTransfer.cls';

const fillBusinessHours: Phase = (at) => {
  const field = findField(at.describe, 'BusinessHoursId');
  const hours = at.host.sobject('BusinessHours');
  if (!field || !hours) return;
  if (!at.store.records.rowsOf(hours).some((r) => r.fields.get('isdefault')?.value?.t === 'Boolean' && r.fields.get('isdefault')!.value!.v)) return;
  for (const row of liveRows(at)) {
    const s = sobject(row.incoming!);
    if ((s.fields.get('businesshoursid')?.value ?? null) === null) s.fields.set('businesshoursid', { name: field.name, value: UNHELD });
  }
};

const dropUnheld: Phase = (at) => {
  for (const row of liveRows(at)) {
    const s = sobject(row.incoming!);
    if (s.fields.get('businesshoursid')?.value === UNHELD) s.fields.delete('businesshoursid');
  }
};

const keepFormerOwner: Phase = (at) => {
  for (const row of liveRows(at)) {
    const was = row.prior ? stringField(row.prior.fields, 'OwnerId') : null;
    if (!row.savedAs || was === null || stringField(at.store.records.get(row.savedAs)!.fields, 'OwnerId') === was) continue;
    noteFormerOwner(at.host.run, row.savedAs, was);
  }
};

const plain = { plain: PROBE };

export const cases: PlatformFamily = {
  family: 'Case',
  objects: [{ object: 'Case', plans: { insert: STANDARD.before('customValidation', fillBusinessHours, { touches: ['BusinessHoursId'] }).after('write', dropUnheld, { touches: ['BusinessHoursId'] }).pinnedBy(PROBE), update: STANDARD.after('write', keepFormerOwner, { touches: ['OwnerId'] }).pinnedBy(TRANSFER), delete: plain, undelete: plain } }],
};
