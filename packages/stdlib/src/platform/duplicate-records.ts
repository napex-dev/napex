// Platform layer, family Duplicate records: a DuplicateRecordSet needs its duplicate rule, and holds a record once (docs/explanation/design/saves.md).
//
// | Behaviour                                                                    | Phase                  | Org setting | Case    | Documentation |
// | ---------------------------------------------------------------------------- | ---------------------- | ----------- | ------- | ------------- |
// | A set without DuplicateRuleId is refused                                     | before customValidation | none       | dml/502 | none          |
// | A record that is already in the set, or earlier in the call, is refused      | after customValidation | none        | dml/502 | none          |
//
// RecordCount is a roll-up of the items (mirror/src/rollups.ts), and deleting a record or a set takes its items along (the schema's cascades).

import { failRow } from '../order-of-execution/custom-validation.ts';
import { sobject } from '../order-of-execution/rows.ts';
import { STANDARD, type PlatformFamily } from '../order-of-execution/save-plan.ts';
import { stringField as text, type StoredFields } from '../order-of-execution/stored-row.ts';
import { createdDescribe, liveRows, type Phase } from '../order-of-execution/types.ts';

/** The plan probe: the sets and items of dml/502. */
const PROBE = 'dml/502-npsp-duplicate-rule-rows.apex';

const needsRule: Phase = (at) => {
  for (const row of liveRows(at)) {
    if (!text(sobject(row.incoming!).fields, 'DuplicateRuleId')) failRow(at, row, [{ code: 'REQUIRED_FIELD_MISSING', message: 'Specify a value for the Duplicate Rule ID field.', fields: [] }]);
  }
};

const keyOf = (fields: StoredFields) => `${text(fields, 'DuplicateRecordSetId')} ${text(fields, 'RecordId')}`;

const onceInASet: Phase = (at) => {
  const items = createdDescribe(at, 'DuplicateRecordItem', 'DuplicateRecordItem');
  const held = new Map(at.store.records.rowsOf(items).map((r) => [keyOf(r.fields), r.id]));
  for (const row of liveRows(at)) {
    const key = keyOf(sobject(row.incoming!).fields);
    const taken = held.get(key);
    if (taken !== undefined) failRow(at, row, [{ code: 'DUPLICATE_VALUE', message: `Already exists in this duplicate record set as ${taken}.`, fields: ['RecordId'] }]);
    else held.set(key, '');
  }
};

const plain = STANDARD.pinnedBy(PROBE);

export const duplicateRecords: PlatformFamily = {
  family: 'duplicate records',
  objects: [
    { object: 'DuplicateRecordSet', plans: { insert: STANDARD.before('customValidation', needsRule, { touches: ['DuplicateRuleId'] }).pinnedBy(PROBE), update: plain, delete: plain, undelete: plain } },
    { object: 'DuplicateRecordItem', plans: { insert: STANDARD.after('customValidation', onceInASet, { touches: ['DuplicateRecordSetId', 'RecordId'] }).pinnedBy(PROBE), update: plain, delete: plain, undelete: plain } },
  ],
};
