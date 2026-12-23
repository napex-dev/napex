// One record in the shape of the UI API's record: the selected fields, queried as the user with their sharing, with relationships as nested records.
// The keys are those of RecordRepresentation (@salesforce/lds-adapters-uiapi) and of the getRecord test data of trailheadapps/lwc-recipes.

import { findField, idFromText, integer, isIdText, sobjectOf,string, type SObjectState, type Value } from '@napex/plugin-api';
import { orgStore, toAuraJson, type StoredRecord } from '@napex/stdlib';
import type { Json } from '../live-org.ts';
import { canSee, type Ui } from './context.ts';
import { notFound, readError } from './errors.ts';
import { recordTypeInfo, recordTypesOf } from './record-types.ts';
import type { Selection } from './selection.ts';
import { fieldValueOf, type FieldValue } from './values.ts';

export type UiRecord = { apiName: string; id: string; fields: { [name: string]: Json }; [key: string]: Json };

/** The record of this Id as the data holds it, seen or not; undefined when there is none. */
export function storedOf(ui: Ui, id: Json | undefined): StoredRecord | undefined {
  if (typeof id !== 'string' || !isIdText(id)) return undefined;
  const found = orgStore(ui.ctx).records.get(idFromText(id));
  return found && !found.deleted ? found : undefined;
}

/** The columns a selection queries: its fields, its parents' and the name of each parent, which is the relationship's `displayValue`. */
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

/** What the org keeps of every record, read off the data: no permission hides them. */
function systemFields(ui: Ui, at: Selection, stored: StoredRecord): { [key: string]: Json } {
  const value = (name: string): Json => {
    const held = stored.fields.get(name.toLowerCase())?.value ?? null;
    return held === null ? null : toAuraJson(ui.ctx, held);
  };
  const typeId = value('RecordTypeId');
  const types = at.d.recordTypes?.some((r) => !r.master) ? recordTypesOf(ui, at.d) : undefined;
  const type = types?.find((t) => !t.master && t.id === typeId);
  // A record of an object without record types has null in both (the getRecord test data of trailheadapps/lwc-recipes).
  return {
    lastModifiedById: value('LastModifiedById'),
    lastModifiedDate: value('LastModifiedDate'),
    recordTypeId: typeId,
    recordTypeInfo: type ? recordTypeInfo(type) : null,
    systemModstamp: value('SystemModstamp'),
  };
}

function represent(ui: Ui, at: Selection, row: SObjectState): UiRecord {
  const id = textOf(row.fields.get('id')?.value)!;
  const stored = orgStore(ui.ctx).records.get(id)!;
  const currency = textOf(row.fields.get('currencyisocode')?.value);
  const fields: { [name: string]: Json } = {};
  for (const [name, field] of at.fields) fields[name] = fieldValueOf(ui, field, row.fields.get(name.toLowerCase())?.value ?? null, currency);
  for (const [relation, { to }] of at.parents) {
    const slot = row.parents.get(relation.toLowerCase())?.value;
    const parent = slot?.t === 'Ref' ? sobjectOf(slot.v) : undefined;
    const parentStored = parent && orgStore(ui.ctx).records.get(textOf(parent.fields.get('id')?.value) ?? '');
    if (!parent || !parentStored) {
      fields[relation] = { value: null, displayValue: null };
      continue;
    }
    // A lookup of several objects gives the parent its own object.
    const own = parentStored.describe === to.d ? to : { ...to, d: (ui.ctx.sobject(parentStored.describe.name) ?? to.d) as Selection['d'] };
    const nameField = own.d.fields.find((f) => f.nameField);
    const nested = represent(ui, own, parent);
    fields[relation] = { value: nested, displayValue: (nameField && textOf(parent.fields.get(nameField.name.toLowerCase())?.value)) ?? null } satisfies FieldValue;
  }
  return { apiName: at.d.name, childRelationships: {}, fields, id, ...systemFields(ui, at, stored) };
}

/** Errors for a record that is not there or not shared with the user; neither code is recorded. */
export function readRecord(ui: Ui, wanted: Selection, id: string): UiRecord {
  const rows = ui.ctx.query(`SELECT ${columns(ui, wanted).join(', ')} FROM ${wanted.d.name} WHERE Id = :wanted`, new Map<string, Value>([['wanted', string(id)]]));
  const first = (ui.ctx.call(rows, 'size', []) as { v: number }).v ? ui.ctx.call(rows, 'get', [integer(0)]) : null;
  const row = first?.t === 'Ref' ? sobjectOf(first.v) : undefined;
  if (row) return represent(ui, wanted, row);
  // Both codes and statuses are not recorded.
  if (storedOf(ui, id)) throw readError(403, 'INSUFFICIENT_ACCESS', "You don't have access to this record.");
  throw notFound();
}
