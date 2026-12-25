// One record in the UI API's shape: the selected fields, queried as the user with their sharing, relationships as nested records.
import { findField, idFromText, isIdText, sobjectOf,string, type SObjectState, type Value } from '@napex/apex-model';
import { toAuraJson } from '@napex/apex-classes';
import { orgRun } from '@napex/apex-classes/apex-host';
import { type StoredRecord } from '@napex/org/records';
import type { Json } from '../shapes.ts';
import { canSee, type Ui } from '../context.ts';
import { notFound } from '../errors.ts';
import { recordTypeInfo, recordTypesOf, untypedRecordTypeId } from '../picklists/record-types.ts';
import type { Selection } from './selection.ts';
import { fieldValueOf, type FieldValue } from './values.ts';

export type UiRecord = { apiName: string; id: string; fields: { [name: string]: Json }; [key: string]: Json };

export function storedOf(ui: Ui, id: Json | undefined): StoredRecord | undefined {
  if (typeof id !== 'string' || !isIdText(id)) return undefined;
  const found = orgRun(ui.ctx).store.records.get(idFromText(id));
  return found && !found.deleted ? found : undefined;
}

function columns(ui: Ui, at: Selection, prefix = ''): string[] {
  const names = new Set(['Id', ...at.fields.keys()]);
  if (findField(at.d, 'CurrencyIsoCode')) names.add('CurrencyIsoCode');
  const name = at.d.fields.find((f) => f.nameField);
  if (prefix && name && canSee(ui, at.d, name)) names.add(name.name);
  const parents = [...at.parents].flatMap(([relation, { lookup, to }]) => {
    names.add(lookup.name);
    return columns(ui, to, `${prefix}${relation}.`);
  });
  return [...[...names].map((n) => prefix + n), ...parents];
}

const textOf = (v: Value | undefined): string | undefined => (v?.t === 'String' ? v.v : undefined);

function systemFields(ui: Ui, at: Selection, stored: StoredRecord): { [key: string]: Json } {
  const value = (name: string): Json => {
    const held = stored.fields.get(name.toLowerCase())?.value ?? null;
    return held === null ? null : toAuraJson(ui.ctx, held);
  };
  const typeId = value('RecordTypeId');
  const types = at.d.recordTypes?.some((r) => !r.master) ? recordTypesOf(ui, at.d) : undefined;
  const type = types?.find((t) => !t.master && t.id === typeId);
  return {
    lastModifiedById: value('LastModifiedById'),
    lastModifiedDate: value('LastModifiedDate'),
    recordTypeId: typeId ?? untypedRecordTypeId(ui, at.d),
    recordTypeInfo: type ? recordTypeInfo(type) : null,
    systemModstamp: value('SystemModstamp'),
  };
}

const asName = (record: UiRecord): UiRecord => ({ ...record, apiName: 'Name', lastModifiedById: null, lastModifiedDate: null, recordTypeId: null, recordTypeInfo: null, systemModstamp: null });

function represent(ui: Ui, at: Selection, row: SObjectState): UiRecord {
  const id = textOf(row.fields.get('id')?.value)!;
  const stored = orgRun(ui.ctx).store.records.get(id)!;
  const currency = textOf(row.fields.get('currencyisocode')?.value);
  const fields: { [name: string]: Json } = {};
  for (const [name, field] of at.fields) fields[name] = fieldValueOf(ui, field, row.fields.get(name.toLowerCase())?.value ?? null, currency);
  for (const [relation, { lookup, to }] of at.parents) {
    const slot = row.parents.get(relation.toLowerCase())?.value;
    const parent = slot?.t === 'Ref' ? sobjectOf(slot.v) : undefined;
    const parentStored = parent && orgRun(ui.ctx).store.records.get(textOf(parent.fields.get('id')?.value) ?? '');
    if (!parent || !parentStored) {
      if (at.implied.has(lookup.name)) delete fields[lookup.name];
      fields[relation] = { value: null, displayValue: null };
      continue;
    }
    const own = parentStored.describe === to.d ? to : { ...to, d: (ui.ctx.sobject(parentStored.describe.name) ?? to.d) as Selection['d'] };
    const nameField = own.d.fields.find((f) => f.nameField);
    const read = represent(ui, own, parent);
    const nested = (lookup.referenceTo?.length ?? 0) > 1 ? asName(read) : read;
    fields[relation] = { value: nested, displayValue: (nameField && textOf(parent.fields.get(nameField.name.toLowerCase())?.value)) ?? null } satisfies FieldValue;
  }
  return { apiName: at.d.name, childRelationships: {}, fields, id, ...systemFields(ui, at, stored) };
}

export function readRecords(ui: Ui, wanted: Selection, tail: string, binds: Map<string, Value>): UiRecord[] {
  return ui.rows(`SELECT ${columns(ui, wanted).join(', ')} FROM ${wanted.d.name} ${tail}`, binds).map((row) => represent(ui, wanted, sobjectOf(row)!));
}

export function readRecord(ui: Ui, wanted: Selection, id: string): UiRecord {
  const [record] = readRecords(ui, wanted, 'WHERE Id = :wanted', new Map([['wanted', string(id)]]));
  if (record) return record;
  throw notFound();
}
