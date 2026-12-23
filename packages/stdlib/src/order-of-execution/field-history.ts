// Order of execution, field history: each change of a tracked field is held in the org store as a row no query names, and becomes a row of the object's history when its transaction commits; never in a test.
//
// The docs: a test creates no history rows, as nothing is committed (Apex Developer Guide, "What Are Apex Unit Tests?"), and
// "Field history is not recorded until the end of a trigger. If you query field history in a trigger, you don't see any history
// for the current transaction" ("Triggers"). Not recorded: that the rest of the transaction sees none either (the reading taken
// here, so a plain anonymous run never does); one row per change, two in one transaction included; the values of Field and
// DataType; what delete, undelete, merge and lead conversion write (nothing here); that history a user may not edit is left out
// (it is written here).

import { findField, newSObject, sobjectOf, string, type FieldDescribe, type NativeContext, type SObjectDescribe, type Value } from '@napex/plugin-api';
import { orgStore, type OrgStore, type StoredRecord } from '../org-store.ts';

/** The object name the store holds every held row under, which no query can write: a savepoint, a failed row and a failed call undo them as any record. */
const HELD = 'FieldHistory#held';
const HELD_ROWS = { name: HELD, fields: [] } as unknown as SObjectDescribe;

/** The prefix of a standard history object, whose schema states none. */
const STANDARD_PREFIX = '017';

/**
 * Called after a row is stored, with what it held before (nothing for an insert). The caller asks only for an object with
 * tracked fields, so any other costs one property read.
 */
export function holdHistory(ctx: NativeContext, store: OrgStore, d: SObjectDescribe, id: string, before: StoredRecord['fields'] | undefined, now: Value): void {
  if (ctx.runningTest()) return;
  const custom = /__c$/i.test(d.name);
  const name = custom ? `${d.name.slice(0, -'__c'.length)}__History` : d.name === 'Opportunity' ? 'OpportunityFieldHistory' : `${d.name}History`;
  const history = ctx.sobject(name);
  const record = store.records.get(id);
  if (!history || !record) return;
  const prefix = history.keyPrefix ?? STANDARD_PREFIX;
  const add = (field: string, oldValue: Value, newValue: Value, dataType: string | null = null) => {
    const row = sobjectOf(newSObject(history))!;
    const set = (column: string, value: Value) => {
      const f = findField(history, column);
      if (f && value !== null) row.fields.set(f.name.toLowerCase(), { name: f.name, value });
    };
    const rowId = store.records.mint(prefix);
    set('Id', string(rowId));
    set(custom ? 'ParentId' : `${d.name}Id`, string(id));
    set('Field', string(field));
    set('DataType', dataType === null ? null : string(dataType));
    set('OldValue', oldValue);
    set('NewValue', newValue);
    // The history's own fields stamp the row with the user and clock of the change; its object's name travels in the row.
    row.fields.set(HELD, { name: HELD, value: string(history.name) });
    store.records.insert({ ...history, name: HELD }, row.fields, { id: rowId, now });
  };

  if (!before) return add('created', null, null);
  for (const tracked of d.trackedFields!) {
    // A standard lookup's metadata names the relationship (`Owner`) or the field (`OwnerId`).
    const field = findField(d, tracked) ?? findField(d, `${tracked}Id`);
    if (!field) continue;
    const key = field.name.toLowerCase();
    const was = before.get(key)?.value ?? null;
    const is = record.fields.get(key)?.value ?? null;
    if (same(ctx, was, is)) continue;
    const label = !field.custom && field.type === 'reference' ? field.name.replace(/Id$/, '') : field.name;
    if (keepsNoValues(field)) add(label, null, null);
    else if (field.type === 'reference') {
      const [wasName, isName] = [nameOf(store, was), nameOf(store, is)];
      if (wasName !== null || isName !== null) add(label, wasName, isName, 'Text');
      add(label, was, is, 'EntityId');
    } else add(label, was, is);
  }
}

/** The held rows become rows of their history objects: called when a transaction commits. A run that never commits keeps none visible. */
export function commitFieldHistory(ctx: NativeContext): void {
  const store = orgStore(ctx);
  for (const { id, fields } of store.records.rowsOf(HELD_ROWS)) {
    const history = ctx.sobject((fields.get(HELD)!.value as { v: string }).v)!;
    const row = new Map(fields);
    row.delete(HELD);
    store.records.purge(id);
    store.records.insert(history, row, { id, asIs: true });
  }
}

/** A String compares by case: a change of case alone is a change. */
function same(ctx: NativeContext, a: Value, b: Value): boolean {
  if (a === null || b === null) return a === b;
  return a.t === 'String' && b.t === 'String' ? a.v === b.v : ctx.equals(a, b);
}

/** Long text and multi-select picklists: the change is tracked, the values are not. */
const keepsNoValues = (f: FieldDescribe): boolean => f.type === 'multipicklist' || (f.type === 'textarea' && (f.length ?? 0) > 255);

/** The name of the record a lookup holds; null when the store holds no such record or no name of it. */
function nameOf(store: OrgStore, id: Value): Value {
  if (id?.t !== 'String') return null;
  const target = store.records.get(id.v);
  const field = target?.describe.fields.find((f) => f.nameField);
  return (field && target!.fields.get(field.name.toLowerCase())?.value) ?? null;
}
