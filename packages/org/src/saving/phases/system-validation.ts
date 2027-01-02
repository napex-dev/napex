// Order of execution, phase system validation: the refusals the org makes before any trigger runs, for every row kind: its Id, a parent record that names no parent, a malformed email address, a text given longer than its field (case dml/367), and the delete of a record the platform locks.

import { NotImplementedError, isFixedMaster, isPlatformEvent } from '@napex/apex-model';
import { accessView } from '../../access/index.ts';
import { badAddress, holdsAddress } from '../checks/email-address.ts';
import { givenTooLong } from '../checks/field-checks.ts';
import { noteEntries, type StoredRecord } from '../../records/index.ts';
import { selfReferenceRefusal } from '../order-of-execution/fire.ts';
import { resolveParents, withLookups } from '../order-of-execution/parent-references.ts';
import { restrictedPicklistRefusal } from '../order-of-execution/picklist-values.ts';
import { recordTypeRefusal } from '../order-of-execution/record-type-defaults.ts';
import { sobject } from '../order-of-execution/rows.ts';
import type { Attempt, AttemptRow, Phase, RowError } from '../order-of-execution/types.ts';

function refusalOf(at: Attempt, row: AttemptRow): RowError | null {
  const id = row.id;
  if (isPlatformEvent(at.describe)) return id && at.entry !== 'eventBus' ? { code: 'INVALID_FIELD_FOR_INSERT_UPDATE', message: "The event can't be published because it contains an ID value.", fields: [] } : null;
  if (row.kind === 'insert') return id ? { code: 'INVALID_FIELD_FOR_INSERT_UPDATE', message: 'cannot specify Id in an insert call', fields: ['Id'] } : recordTypeRefusal(at.describe, row.record, (d) => accessView(at.host.run, at.host.caller).recordTypes(d), at.ofFlow) ?? restrictedPicklistRefusal(at.describe, row.record, (name) => at.host.sobject(name));
  if (!id) return { code: 'MISSING_ARGUMENT', message: `Id not specified in an ${row.kind} call`, fields: [] };
  const { name, keyPrefix } = sobject(row.record).describe;
  if (row.kind === 'update' && keyPrefix && !id.startsWith(keyPrefix)) {
    return { code: 'INVALID_ID_FIELD', message: `'${id.slice(0, 15)}' is not a valid Salesforce ID for the type ${name}`, fields: [] };
  }
  const saved = at.store.records.get(id);
  if (row.kind === 'undelete') return undeleteRefusal(at, row, saved);
  if (!saved) {
    if (row.kind === 'delete' && at.host.orgHolds(id)) throw new NotImplementedError('delete of a record the org holds and the run does not', at.host.loc);
    return { code: 'INVALID_CROSS_REFERENCE_KEY', message: 'invalid cross reference id', fields: [] };
  }
  if (saved.deleted) return { code: 'ENTITY_IS_DELETED', message: 'entity is deleted', fields: [] };
  if (row.kind === 'delete') return selfReferenceRefusal(at.host.run, id, 'delete');
  return masterRefusal(at, row, saved) ?? restrictedPicklistRefusal(at.describe, row.record, (name) => at.host.sobject(name));
}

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

function undeleteRefusal(at: Attempt, row: AttemptRow, saved: StoredRecord | undefined): RowError | null {
  const { store, host } = at;
  if (!saved) throw new NotImplementedError(`undelete of ${row.id}, which the org never had`, host.loc);
  if (!saved.deleted || saved.emptied) return { code: 'UNDELETE_FAILED', message: 'Entity is not in the recycle bin', fields: [] };
  const master = saved.describe.fields.some((f) => f.cascadeDelete && store.records.get(String(saved.fields.get(f.name.toLowerCase())?.value?.v))?.deleted);
  if (master) throw new NotImplementedError(`undelete of ${row.id}, whose master record is deleted`, host.loc);
  return null;
}

function givenRefusal(at: Attempt, row: AttemptRow): RowError | null {
  if ((row.kind !== 'insert' && row.kind !== 'update') || isPlatformEvent(at.describe)) return null;
  const given = sobject(row.record);
  const bad = at.entry === 'testData' ? null : badAddress(at.describe, given.fields, at.host.loc);
  if (bad) {
    if (row.kind === 'update' && holdsAddress(at.store.records.get(row.id!)?.fields.get(bad.field)?.value, bad.value)) throw new NotImplementedError(`an update that writes the malformed email address ${at.describe.name} already holds`, at.host.loc);
    return bad.error;
  }
  return at.options?.allowFieldTruncation || given.allowFieldTruncation ? null : givenTooLong(given);
}

export const systemValidation: Phase = (at) => {
  const parents = resolveParents(at.host, at.rows.filter((r) => (r.kind === 'insert' || r.kind === 'update') && !at.unfoundParents?.has(r.index)));
  for (const row of at.rows) {
    noteEntries(at.host.run, at.describe, sobject(row.record).fields, 'tried');
    const lookups = parents.lookups.get(row.index);
    if (lookups) row.record = withLookups(row.record, lookups);
    const refusal = refusalOf(at, row) ?? at.unfoundParents?.get(row.index) ?? parents.refused.get(row.index) ?? givenRefusal(at, row);
    const held = !refusal && row.kind === 'update' ? selfReferenceRefusal(at.host.run, row.id!, 'update') : null;
    if (held) at.errors.set(row.index, [held]);
    if (!refusal) continue;
    at.errors.set(row.index, [refusal]);
    at.refused.add(row.index);
  }
};
