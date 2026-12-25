// Order of execution, field history (cases dml/558-560): tracked changes and merge and conversion events are held as unqueryable rows until commit; never in a test.
import type { SaveHost } from '../save-host.ts';
import { Decimal, datetimeValue, findField, nowMs, newSObject, sobjectOf, string, type FieldDescribe, type SObjectDescribe, type Value } from '@napex/apex-model';
import { accessView } from '../../access/index.ts';
import { type OrgRun, type HeldStore, type StoredRecord, unrecorded, fillSystemFields, runningUserId } from '../../records/index.ts';

const STANDARD_PREFIX = '017';

const EVENTS = new Set(['accountCreatedFromLead', 'accountUpdatedByLead', 'accountMerged', 'contactCreatedFromLead', 'contactUpdatedByLead', 'contactMerged', 'leadConverted', 'leadMerged']);

export function historyName(d: SObjectDescribe): string {
  if (d.name.endsWith('__c')) return `${d.name.slice(0, -'__c'.length)}__History`;
  return d.name === 'Opportunity' ? 'OpportunityFieldHistory' : `${d.name}History`;
}

const parentColumn = (d: SObjectDescribe): string => (d.name.endsWith('__c') ? 'ParentId' : `${d.name}Id`);

function addRow(host: SaveHost, store: HeldStore, d: SObjectDescribe, id: string, now: Value, columns: Record<string, Value>): void {
  const history = host.sobject(historyName(d));
  if (!history) return;
  const row = sobjectOf(newSObject(history))!;
  const rowId = store.records.mint(history.keyPrefix ?? STANDARD_PREFIX);
  for (const [column, value] of Object.entries({ Id: string(rowId), [parentColumn(d)]: string(id), ...columns })) {
    const f = findField(history, column);
    if (f && value !== null) row.fields.set(f.name.toLowerCase(), { name: f.name, value });
  }
  fillSystemFields(history, row.fields, { user: runningUserId(host.run), now, insert: true });
  host.run.heldHistory.push({ history, fields: row.fields });
}

export function holdHistory(host: SaveHost, store: HeldStore, d: SObjectDescribe, id: string, before: StoredRecord['fields'] | undefined, now: Value): void {
  if (host.runningTest()) return;
  const record = store.records.get(id);
  if (!record) return;
  const add = (field: Value, oldValue: Value, newValue: Value, dataType: Value) => addRow(host, store, d, id, now, { Field: field, DataType: dataType, OldValue: oldValue, NewValue: newValue });

  if (!before) return add(string('created'), null, null, string('Text'));
  const access = accessView(host.run, host.caller);
  for (const tracked of d.trackedFields!) {
    const field = findField(d, tracked) ?? findField(d, `${tracked}Id`);
    if (!field) continue;
    const key = field.name.toLowerCase();
    const was = before.get(key)?.value ?? null;
    const is = record.fields.get(key)?.value ?? null;
    if (sameSaved(host, was, is)) continue;
    const gap = unrecorded(`field history of ${d.name}.${field.name}`);
    const label = access.restricted() && !access.canField(d, field, 'edit') ? unrecorded(`field history of ${d.name}.${field.name}, which the running user may not edit`) : labelOf(d, field, gap);
    const custom = field.custom || d.name.endsWith('__c');
    if (keepsNoValues(field)) add(label, null, null, dataTypeOf(field, custom, gap));
    else if (field.type === 'reference') {
      const [wasName, isName] = [nameOf(store, was), nameOf(store, is)];
      if (wasName !== null || isName !== null) add(label, wasName, isName, custom ? string('Text') : gap);
      add(label, was, is, custom ? string('EntityId') : gap);
    } else add(label, unpadded(was), unpadded(is), dataTypeOf(field, custom, gap));
  }
}

function labelOf(d: SObjectDescribe, field: FieldDescribe, gap: Value): Value {
  if (d.name.endsWith('__c') || field.custom) return string(field.name);
  if (field.nameField) return d.name === 'Account' ? string('TextName') : gap;
  return field.type === 'reference' ? gap : string(field.name);
}

const CUSTOM_TYPES: Partial<Record<FieldDescribe['type'], string>> = { string: 'Text', double: 'Double', currency: 'Currency', percent: 'Percent', boolean: 'Boolean', date: 'DateOnly', datetime: 'DateTime', email: 'Email', phone: 'Phone', url: 'Url', picklist: 'DynamicEnum', multipicklist: 'MultiEnum' };
const STANDARD_TYPES: Partial<Record<FieldDescribe['type'], string>> = { string: 'Text', picklist: 'DynamicEnum' };

function dataTypeOf(field: FieldDescribe, custom: boolean, gap: Value): Value {
  if (custom && field.type === 'textarea') return string((field.length ?? 0) > 255 ? 'StringPlusClob' : 'MultiLineText');
  const name = (custom ? CUSTOM_TYPES : STANDARD_TYPES)[field.type];
  return name ? string(name) : gap;
}

function unpadded(v: Value): Value {
  if (v?.t !== 'Decimal' || !v.v.scale) return v;
  let { unscaled, scale } = v.v;
  while (scale > 0 && unscaled % 10n === 0n) [unscaled, scale] = [unscaled / 10n, scale - 1];
  return { t: 'Decimal', v: new Decimal(unscaled, scale) };
}

export function historyEvent(host: SaveHost, d: SObjectDescribe, id: string, event: string, old: Value = null): void {
  if (host.runningTest() || !d.trackedFields) return;
  const history = host.sobject(historyName(d));
  if (!history) return;
  const store = host.run.store;
  const field = EVENTS.has(event) ? string(event) : unrecorded(`the field history of ${d.name}: ${event}`);
  const columns = { Field: field, DataType: string('Text'), OldValue: old };
  if (event.endsWith('CreatedFromLead')) {
    const parent = parentColumn(d).toLowerCase();
    const rows = host.run.heldHistory;
    const at = rows.findIndex((r) => {
      const [of, what] = [r.fields.get(parent)?.value, r.fields.get('field')?.value];
      return of?.t === 'String' && of.v === id && what?.t === 'String' && what.v === 'created';
    });
    if (at >= 0) return void (rows[at] = { ...rows[at]!, fields: new Map(rows[at]!.fields).set('field', { name: 'Field', value: field }) });
  }
  addRow(host, store, d, id, datetimeValue(nowMs()), columns);
}

export function commitFieldHistory(run: OrgRun): void {
  for (const { history, fields } of run.heldHistory.splice(0)) run.store.records.insert(history, fields, { id: (fields.get('id')!.value as { v: string }).v, asIs: true });
}

export function sameSaved(host: SaveHost, a: Value, b: Value): boolean {
  if (a === null || b === null) return a === b;
  return a.t === 'String' && b.t === 'String' ? a.v === b.v : host.equals(a, b);
}

const keepsNoValues = (f: FieldDescribe): boolean => f.type === 'multipicklist' || (f.type === 'textarea' && (f.length ?? 0) > 255);

function nameOf(store: HeldStore, id: Value): Value {
  if (id?.t !== 'String') return null;
  const target = store.records.get(id.v);
  const field = target?.describe.fields.find((f) => f.nameField);
  return (field && target!.fields.get(field.name.toLowerCase())?.value) ?? null;
}
