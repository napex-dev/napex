// Merge (case dml/304): Database.merge and the `merge` statement fold up to two duplicates into a master record: the master takes the values the caller set, the duplicates' children move to it, and the duplicates go to the recycle bin with MasterRecordId set.

import { ApexException, NotImplementedError, definePlugin, findField, nullPointer, sobjectOf, string, type ApexObject, type NativeContext, type SObjectDescribe, type Value } from '@napex/plugin-api';
import { accessView } from './access-view.ts';
import { systemByVersion } from './access-mode.ts';
import { checkAccessLevel, withAccessLevels } from './access-level.ts';
import { countDml } from './limits.ts';
import { orgStore } from './org-store.ts';
import { listOf, resultValue } from './database-results.ts';
import { dmlException, record, sobject } from './order-of-execution/index.ts';
import { fire } from './order-of-execution/fire.ts';
import type { DmlRow, RowError } from './order-of-execution/index.ts';

const AL = 'System.AccessLevel';

/** The most duplicates one merge takes: three records with the master (case dml/304). */
const MAX_DUPLICATES = 2;

/** Why the org refuses a merge, or nothing. The first refusal is the one it reports. */
function refusalOf(ctx: NativeContext, master: ApexObject, masterId: string | null, duplicates: string[]): RowError | null {
  if (masterId === null) return { code: 'MISSING_ARGUMENT', message: 'null master record id', fields: [] };
  if (duplicates.length > MAX_DUPLICATES) {
    return { code: 'LIMIT_EXCEEDED', message: `A single merge request cannot involve more than 3 records, including the master record, had ${duplicates.length} for master record ${masterId}`, fields: [] };
  }
  if (duplicates.includes(masterId)) return { code: 'INVALID_ID_FIELD', message: `The master record id ${masterId} appears in the merge id list`, fields: [] };
  const store = orgStore(ctx);
  const held = store.records.get(masterId);
  if (!held) throw new NotImplementedError(`merge into ${masterId}, a record the org never had`, ctx.loc);
  if (held.deleted) return { code: 'ENTITY_IS_DELETED', message: 'entity is deleted', fields: [] };
  for (const id of duplicates) {
    const dup = store.records.get(id);
    if (!dup) throw new NotImplementedError(`merge of ${id}, a record the org never had`, ctx.loc);
    if (dup.describe.name !== sobjectOf(master)!.describe.name) throw new NotImplementedError('merge of records of two SObject types', ctx.loc);
    if (dup.deleted) return { code: 'ENTITY_IS_DELETED', message: 'entity is deleted', fields: [] };
  }
  return null;
}

/** The Ids a merge's duplicates argument names: a record, an Id, or a list of either. An unsaved record is the StringException the org raises. */
function duplicateIds(ctx: NativeContext, v: Value | undefined): string[] {
  if (v === null || v === undefined) throw new ApexException('System.NullPointerException', 'Duplicate records can not be null.');
  const one = (item: Value, index: number): string => {
    if (item === null) throw new ApexException('System.NullPointerException', 'Duplicate records can not be null.');
    if (item.t === 'String') return item.v;
    const record = item.t === 'Ref' ? sobjectOf(item.v) : undefined;
    if (!record) throw new NotImplementedError('merge of something that is no record or Id', ctx.loc);
    const id = record.fields.get('id')?.value;
    if (id?.t !== 'String') throw new ApexException('System.StringException', `Invalid id at index ${index}: null`);
    return id.v;
  };
  if (v.t === 'String') return [v.v];
  if (v.t !== 'Ref') throw new NotImplementedError(`merge of a ${v.t}`, ctx.loc);
  if (sobjectOf(v.v)) return [one(v, 0)];
  const items = (v.v.native as { items?: Value[] } | undefined)?.items;
  if (!items) throw new NotImplementedError(`merge of a ${v.v.type.name}`, ctx.loc);
  return items.map(one);
}

/** What the platform would run on a merge and that is not built: a Gap, where the object has any. */
function refuseUnbuilt(ctx: NativeContext, d: SObjectDescribe): void {
  if (d.recordFlows?.length || d.workflowRules?.length || d.validationRules?.length) throw new NotImplementedError(`merge of ${d.name}, which has flows, workflow rules or validation rules`, ctx.loc);
}

interface Merged {
  id: string;
  errors: RowError[];
  merged: string[];
  related: string[];
}

/** One merge: validated, then done. Returns the master's result; under all or none a refusal throws the DmlException. */
function merge(ctx: NativeContext, masterValue: Value | undefined, others: Value | undefined, allOrNone: boolean): Merged {
  if (masterValue === null || masterValue === undefined) throw nullPointer();
  const master = masterValue.t === 'Ref' ? sobjectOf(masterValue.v) : undefined;
  if (!master) throw new NotImplementedError('merge into something that is no record', ctx.loc);
  // A user who may not read the object is refused before the merge starts (case tests/Tst_MinimumAccessStandard).
  const access = accessView(ctx);
  if (!systemByVersion(ctx) && access.restricted() && !access.canObject(master.describe, 'read')) throw new ApexException('System.SecurityException', `Access to entity '${master.describe.name}' denied`);
  const masterIdValue = master.fields.get('id')?.value;
  const masterId = masterIdValue?.t === 'String' ? masterIdValue.v : null;
  const duplicates = duplicateIds(ctx, others);
  countDml(ctx, 1);
  const refused = refusalOf(ctx, (masterValue as { v: ApexObject }).v, masterId, duplicates);
  if (refused) {
    if (allOrNone) {
      const row: DmlRow = { ...refused, index: 0, id: masterId };
      throw dmlException(ctx, 'merge', [row], [(masterValue as { v: ApexObject }).v]);
    }
    if (masterId === null) throw new NotImplementedError('a merge without a master Id, with allOrNone false', ctx.loc);
    return { id: masterId, errors: [refused], merged: [], related: [] };
  }
  refuseUnbuilt(ctx, master.describe);
  const store = orgStore(ctx);
  const id = masterId!;
  const d = master.describe;
  const refuseWith = (failure: RowError): Merged => {
    if (allOrNone) throw dmlException(ctx, 'merge', [{ ...failure, index: 0, id }], [(masterValue as { v: ApexObject }).v]);
    return { id, errors: [failure], merged: [], related: [] };
  };
  // The losing records' delete triggers run first, before and after the delete, and then the master's update triggers, even when it set nothing (case triggers/056).
  const losers = (): ApexObject[] => duplicates.map((dup) => record(d, store.records.get(dup)!.fields, true));
  const beforeDelete = fire(ctx, d, 'delete', true, null, losers());
  if (beforeDelete) return refuseWith(beforeDelete);
  const prior = store.records.get(id)!.fields;
  // The duplicates' children move to the master.
  const related: string[] = [];
  for (const child of master.describe.childRelationships ?? []) {
    if (!child.field) continue;
    const childDescribe = ctx.sobject(child.childSObject);
    if (!childDescribe) continue;
    const key = child.field.toLowerCase();
    for (const row of store.records.rowsOf(childDescribe)) {
      const pointed = row.fields.get(key)?.value;
      if (pointed?.t !== 'String' || !duplicates.includes(pointed.v)) continue;
      store.records.update(row.id, (fields) => fields.set(key, { name: child.field!, value: string(id) }));
      related.push(row.id);
    }
  }
  // The duplicates go to the recycle bin, naming the master.
  const field = findField(master.describe, 'MasterRecordId');
  for (const dup of duplicates) {
    if (field) store.records.update(dup, (fields) => fields.set('masterrecordid', { name: field.name, value: string(id) }), { asIs: true });
  }
  const gone = losers();
  for (const dup of duplicates) store.records.delete(dup);
  const afterDelete = fire(ctx, d, 'delete', false, null, gone);
  if (afterDelete) return refuseWith(afterDelete);
  // The master takes the values the caller set (and a before update trigger's changes), then its update triggers run, even when nothing was set.
  const incoming = record(d, new Map([...prior, ...master.fields]));
  const beforeUpdate = fire(ctx, d, 'update', true, [incoming], [record(d, prior, true)]);
  if (beforeUpdate) return refuseWith(beforeUpdate);
  const set = [...sobject(incoming).fields].filter(([key, slot]) => key !== 'id' && (master.fields.has(key) || prior.get(key)?.value !== slot.value));
  if (set.length) store.records.update(id, (fields) => set.forEach(([key, slot]) => fields.set(key, { ...slot })));
  const afterUpdate = fire(ctx, d, 'update', false, [record(d, store.records.get(id)!.fields, true)], [record(d, prior, true)]);
  if (afterUpdate) return refuseWith(afterUpdate);
  return { id, errors: [], merged: duplicates, related };
}

export const mergePlugin = definePlugin({
  name: 'stdlib/merge',
  register(r) {
    const flag = (v: Value | undefined): boolean => {
      if (v === null || v === undefined) throw nullPointer();
      return v.t === 'Boolean' && v.v;
    };
    const resultOf = (ctx: NativeContext, done: Merged): Value =>
      resultValue(ctx, 'MergeResult', { id: done.id, errors: done.errors, errorsAbsent: !done.errors.length }, { lists: { mergedrecordids: done.merged, updatedrelatedids: done.related } });
    const one = (ctx: NativeContext, master: Value | undefined, others: Value | undefined, all: boolean) => resultOf(ctx, merge(ctx, master, others, all));
    const many = (ctx: NativeContext, master: Value | undefined, others: Value | undefined, all: boolean) => listOf(ctx, 'Database.MergeResult', [resultOf(ctx, merge(ctx, master, others, all))]);
    // A duplicate given as one record or Id returns the one result; a list returns a list of it. The list types are one overload to the runtime (erased).
    const overloads = (second: string, list: boolean) => {
      const make = list ? many : one;
      const returns = list ? 'List<Database.MergeResult>' : 'Database.MergeResult';
      return [
        { params: ['SObject', second], returns, impl: (ctx: NativeContext, [m, o]: Value[]) => make(ctx, m, o, true) },
        { params: ['SObject', second, 'Boolean'], returns, impl: (ctx: NativeContext, [m, o, all]: Value[]) => make(ctx, m, o, flag(all)) },
        { params: ['SObject', second, 'Boolean', AL], returns, impl: (ctx: NativeContext, [m, o, all, level]: Value[]) => { checkAccessLevel(ctx, level, 4); return make(ctx, m, o, flag(all)); } },
      ];
    };
    r.defineClass('Database', {
      statics: withAccessLevels({
        merge: [...overloads('SObject', false), ...overloads('Id', false), ...overloads('List<SObject>', true)],
      }),
    });
  },
});
