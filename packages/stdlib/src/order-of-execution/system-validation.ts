// Order of execution, phase system validation: the refusals the org makes before any trigger runs, for every row kind: its Id, and the delete of a record the platform locks.

import { NotImplementedError, isFixedMaster } from '@napex/plugin-api';
import { isEventObject } from '../event-bus.ts';
import type { StoredRecord } from '../org-store.ts';
import { selfDeleteRefusal } from './fire.ts';
import { restrictedPicklistRefusal } from './picklist-values.ts';
import { recordTypeRefusal } from './record-type-defaults.ts';
import { sobject } from './rows.ts';
import type { Attempt, AttemptRow, Phase, RowError } from './types.ts';

/** The errors the org reports for a row before any trigger runs: its Id (cases dml/*, triggers/*). */
function refusalOf(at: Attempt, row: AttemptRow): RowError | null {
  const id = row.id;
  // An event the code holds a key of was published: only EventBus.publish publishes it again (cases events/001, 010).
  if (isEventObject(at.describe)) return id && at.entry !== 'eventBus' ? { code: 'INVALID_FIELD_FOR_INSERT_UPDATE', message: "The event can't be published because it contains an ID value.", fields: [] } : null;
  if (row.kind === 'insert') return id ? { code: 'INVALID_FIELD_FOR_INSERT_UPDATE', message: 'cannot specify Id in an insert call', fields: ['Id'] } : recordTypeRefusal(at.describe, row.record) ?? restrictedPicklistRefusal(at.describe, row.record);
  if (!id) return { code: 'MISSING_ARGUMENT', message: `Id not specified in an ${row.kind} call`, fields: [] };
  const { name, keyPrefix } = sobject(row.record).describe;
  if (row.kind === 'update' && keyPrefix && !id.startsWith(keyPrefix)) {
    return { code: 'INVALID_ID_FIELD', message: `'${id.slice(0, 15)}' is not a valid Salesforce ID for the type ${name}`, fields: [] };
  }
  const saved = at.store.records.get(id);
  if (row.kind === 'undelete') return undeleteRefusal(at, row, saved);
  if (!saved) {
    if (row.kind === 'delete' && at.ctx.orgHolds(id)) throw new NotImplementedError('delete of a record the org holds and the run does not', at.ctx.loc);
    // A delete of a record that never was fails as an update of one does (case dml/468).
    return { code: 'INVALID_CROSS_REFERENCE_KEY', message: 'invalid cross reference id', fields: [] };
  }
  if (saved.deleted) return { code: 'ENTITY_IS_DELETED', message: 'entity is deleted', fields: [] };
  if (row.kind === 'delete') return selfDeleteRefusal(at.ctx, id);
  return masterRefusal(at, row, saved) ?? restrictedPicklistRefusal(at.describe, row.record);
}

/** An update may name a detail's master only as it is, unless the master-detail is reparentable (case dml/504). */
function masterRefusal(at: Attempt, row: AttemptRow, saved: StoredRecord): RowError | null {
  const { fields } = sobject(row.record);
  const moved = at.describe.fields.filter((f) => {
    const given = isFixedMaster(f) ? fields.get(f.name.toLowerCase()) : undefined;
    if (!given) return false;
    const held = saved.fields.get(f.name.toLowerCase())?.value;
    return (given.value?.t === 'String' ? given.value.v : null) !== (held?.t === 'String' ? held.v : null);
  });
  if (!moved.length) return null;
  const names = moved.map((f) => f.name);
  return {
    code: 'INVALID_FIELD_FOR_INSERT_UPDATE',
    message: `Unable to create/update fields: ${names.join(', ')}. Please check the security settings of this field and verify that it is read/write for your profile or permission set.`,
    fields: names,
  };
}

/** What the org says of an undelete: only a record in the recycle bin comes back (case triggers/021); what it says of the rest is not recorded. */
function undeleteRefusal(at: Attempt, row: AttemptRow, saved: StoredRecord | undefined): RowError | null {
  const { store, ctx } = at;
  if (!saved) throw new NotImplementedError(`undelete of ${row.id}, which the org never had`, ctx.loc);
  // A record emptied from the bin is no longer in it (case dml/303).
  if (!saved.deleted || saved.emptied) return { code: 'UNDELETE_FAILED', message: 'Entity is not in the recycle bin', fields: [] };
  const master = saved.describe.fields.some((f) => f.cascadeDelete && store.records.get(String(saved.fields.get(f.name.toLowerCase())?.value?.v))?.deleted);
  if (master) throw new NotImplementedError(`undelete of ${row.id}, whose master record is deleted`, ctx.loc);
  return null;
}

/**
 * A row refused here is out of the attempt for good: its error does not undo the attempt and no trigger runs for it. All
 * or none stops the attempt at the first refusal. With triggers, what the org does when they fail is not recorded: those rows are left out.
 */
export const systemValidation: Phase = (at) => {
  for (const row of at.rows) {
    const refusal = refusalOf(at, row);
    if (!refusal) continue;
    at.errors.set(row.index, [refusal]);
    at.refused.add(row.index);
  }
  if (at.allOrNone && at.refused.size) at.stop = true;
};
