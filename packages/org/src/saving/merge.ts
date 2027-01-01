// Merge (case dml/304): Database.merge and the `merge` statement fold up to two duplicates into a master record: the master takes the values the caller set, the duplicates' children move to it, and the duplicates go to the recycle bin with MasterRecordId set.

import type { SaveHost } from './save-host.ts';
import { refuseUnrecordedName, storedFieldValue } from '../formulas/index.ts';
import { historyEvent, historyName } from './order-of-execution/field-history.ts';
import { ApexException, NotImplementedError, findField, leavable, orLeaveOut, sobjectOf, string, type ApexObject, type SObjectDescribe, type Value } from '@napex/apex-model';
import { accessView } from '../access/index.ts';
import { countDml, undoPoint, unrecorded } from '../records/index.ts';
import { dmlException } from './order-of-execution/exception.ts';
import { record, recordFromId, sobject } from './order-of-execution/rows.ts';
import { save, withoutDuplicateRules } from './order-of-execution/save.ts';
import type { Phase, RowError } from './order-of-execution/types.ts';

const MAX_DUPLICATES = 2;

function refusalOf(host: SaveHost, master: ApexObject, masterId: string | null, duplicates: string[]): RowError | null {
  if (masterId === null) return { code: 'MISSING_ARGUMENT', message: 'null master record id', fields: [] };
  if (duplicates.length > MAX_DUPLICATES) {
    return { code: 'LIMIT_EXCEEDED', message: `A single merge request cannot involve more than 3 records, including the master record, had ${duplicates.length} for master record ${masterId}`, fields: [] };
  }
  if (duplicates.includes(masterId)) return { code: 'INVALID_ID_FIELD', message: `The master record id ${masterId} appears in the merge id list`, fields: [] };
  const store = host.run.store;
  const held = store.records.get(masterId);
  if (!held) throw new NotImplementedError(`merge into ${masterId}, a record the org never had`, host.loc);
  if (held.deleted) return { code: 'ENTITY_IS_DELETED', message: 'entity is deleted', fields: [] };
  for (const id of duplicates) {
    const dup = store.records.get(id);
    if (!dup) throw new NotImplementedError(`merge of ${id}, a record the org never had`, host.loc);
    if (dup.describe.name !== sobjectOf(master)!.describe.name) throw new NotImplementedError('merge of records of two SObject types', host.loc);
    if (dup.deleted) return { code: 'ENTITY_IS_DELETED', message: 'entity is deleted', fields: [] };
  }
  return null;
}

const AUTOMATION_RECORDED = new Set(['Account', 'Contact', 'Lead']);

function refuseUnbuilt(host: SaveHost, d: SObjectDescribe): void {
  const onDelete = d.recordFlows?.filter((f) => f.on.includes('delete')) ?? [];
  for (const { name } of onDelete) {
    const what = leavable('Flow', name);
    if (host.leavesOut(what, () => true)) continue;
    orLeaveOut(what, () => {
      throw new NotImplementedError(`merge of ${d.name}, which has delete flows`, host.loc);
    });
  }
  const automated = (d.recordFlows?.length ?? 0) > onDelete.length || d.workflowRules?.length || d.validationRules?.length;
  if (automated && !AUTOMATION_RECORDED.has(d.name)) throw new NotImplementedError(`merge of ${d.name}, which has flows, workflow rules or validation rules`, host.loc);
}

function mergedNames(host: SaveHost, d: SObjectDescribe, duplicates: readonly string[]): Value {
  const name = d.fields.find((f) => f.nameField);
  if (!d.trackedFields || !name || host.runningTest()) return null;
  if (d.name === 'Lead' && duplicates.length > 1) return unrecorded('the field history of a merge of more than one duplicate lead');
  const names = duplicates.map((dup) => {
    const row = host.run.store.records.get(dup)!;
    refuseUnrecordedName(host.formulas, row, name, 'the field history of a merge, which holds');
    const text = [storedFieldValue(host.formulas, row, name), ...(d.name === 'Lead' ? [row.fields.get('company')?.value ?? null] : [])];
    return text.flatMap((v) => (v?.t === 'String' ? v.v : [])).join(', ');
  });
  return string(names.join(', '));
}

export interface Merged {
  id: string;
  errors: RowError[];
  merged: string[] | null;
  related: string[] | null;
}

function handOver(d: SObjectDescribe, id: string, duplicates: readonly string[], related: string[]): Phase {
  const moveChildren: Phase = ({ host, store, rows }) => {
    for (const child of d.childRelationships ?? []) {
      const childDescribe = child.field ? host.sobject(child.childSObject) : undefined;
      if (!child.field || !childDescribe) continue;
      const key = child.field.toLowerCase();
      const ofDuplicate = [...store.records.rowsOf(childDescribe)].filter((row) => {
        const pointed = row.fields.get(key)?.value;
        return pointed?.t === 'String' && duplicates.includes(pointed.v);
      });
      for (const row of ofDuplicate) {
        if (childDescribe.name === historyName(d)) {
          store.records.delete(row.id);
          continue;
        }
        store.records.update(row.id, (fields) => fields.set(key, { name: child.field!, value: string(id) }));
        if (childDescribe.trackedFields?.some((f) => f.toLowerCase() === key)) historyEvent(host, childDescribe, row.id, `a merge moving ${child.field}`);
        related.push(row.id);
      }
    }
    const field = findField(d, 'MasterRecordId');
    if (!field) return;
    for (const row of rows) {
      const slot = { name: field.name, value: string(id) };
      store.records.update(row.id!, (fields) => fields.set('masterrecordid', slot), { asIs: true });
      sobject(row.outgoing!).fields.set('masterrecordid', { ...slot });
    }
  };
  return moveChildren;
}

const stopAtARefusal: Phase = (at) => {
  if (at.errors.size) at.abandoned = true;
};

const TRIGGER_REFUSALS = new Set(['FIELD_CUSTOM_VALIDATION_EXCEPTION', 'CANNOT_INSERT_UPDATE_ACTIVATE_ENTITY']);

function deleteFailed(host: SaveHost, { code, message }: RowError): RowError {
  if (!TRIGGER_REFUSALS.has(code)) throw new NotImplementedError(`a merge whose delete of the duplicates is refused: ${code}`, host.loc);
  return { code: 'DELETE_FAILED', message, fields: [] };
}

export function merge(host: SaveHost, masterRecord: ApexObject, duplicateIds: () => string[], allOrNone: boolean): Merged {
  const master = sobjectOf(masterRecord)!;
  const d = master.describe;
  const access = accessView(host.run, host.caller);
  if (access.enforcedOnSave() && !access.canObject(d, 'read')) throw new ApexException('System.SecurityException', `Access to entity '${d.name}' denied`);
  const masterIdValue = master.fields.get('id')?.value;
  const masterId = masterIdValue?.t === 'String' ? masterIdValue.v : null;
  const duplicates = duplicateIds();
  countDml(host.run, 1, host.loc);
  const may = (op: 'edit' | 'delete') => !access.enforcedOnSave() || access.canObject(d, op);
  const refuse = (failures: RowError[]): Merged => {
    if (allOrNone) throw dmlException(host.loc, 'merge', failures.map((failure) => ({ ...failure, index: 0, id: masterId })), [masterRecord]);
    if (masterId === null) throw new NotImplementedError('a merge without a master Id, with allOrNone false', host.loc);
    return { id: masterId, errors: failures, merged: null, related: null };
  };
  if (!may('edit') || !may('delete')) {
    if (may('edit') || may('delete')) throw new NotImplementedError(`merge of ${d.name} by a user who may edit or delete it but not both`, host.loc);
    return refuse([{ code: 'INSUFFICIENT_ACCESS_ON_CROSS_REFERENCE_ENTITY', message: `insufficient access rights on entity: ${d.name}`, fields: [] }]);
  }
  const refused = refusalOf(host, masterRecord, masterId, duplicates);
  if (refused) return refuse([refused]);
  refuseUnbuilt(host, d);
  const id = masterId!;
  const own = { allOrNone: false, uncounted: true, once: true } as const;
  const related: string[] = [];
  const point = undoPoint(host.run);
  const undone = (failures: RowError[]): Merged => {
    point.refuse();
    return refuse(failures);
  };
  const losers = duplicates.map((dup) => recordFromId(d, string(dup)));
  const deleted = save(host, { ...own, verb: 'delete', rows: losers, plan: (plan) => plan.before('customValidation', handOver(d, id, duplicates, related), { touches: [] }).before('write', stopAtARefusal, { touches: [] }) });
  const lost = deleted.flatMap((r) => r.errors)[0];
  if (lost) return undone([deleteFailed(host, lost)]);
  const [kept] = save(host, { ...own, verb: 'update', rows: [record(d, master.fields)], plan: withoutDuplicateRules });
  if (kept!.errors.length) return undone(kept!.errors);
  historyEvent(host, d, id, `${d.name.toLowerCase()}Merged`, mergedNames(host, d, duplicates));
  return { id, errors: [], merged: duplicates, related };
}
