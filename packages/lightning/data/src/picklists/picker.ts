// What lightning-record-picker asks the server: the records a search term finds and the record of its value, as the user with their access and sharing.

import type { SObjectSchema } from '@napex/schema';
import { findRelationship } from '@napex/apex-model';
import type { Json } from '../shapes.ts';
import { describeOf, fieldOf, gap, nameFields, objectName, type Args, type Ui } from '../context.ts';
import { readError, UiError } from '../errors.ts';
import { readableObject } from '../object-info.ts';
import { bound, filterCondition, pathField, type Binds } from './picker-filter.ts';
import { readRecord, readRecords, storedOf, type UiRecord } from '../records/record.ts';
import { NoSuchColumn, select, selectionOf, type Selection } from '../records/selection.ts';

const OFFERED = 100;

type Shown = { id: string; primary: string; additional?: string };
type Object_ = { [name: string]: Json };

const part = (given: Json | undefined): Object_ => (given && typeof given === 'object' && !Array.isArray(given) ? given : {});

interface Picker {
  d: SObjectSchema;
  refuseUnknownFields(): void;
  matches(term: string): string[];
  filter: string | undefined;
  binds: Binds;
  wanted: Selection;
  shown(record: UiRecord): Shown;
}

function names(ui: Ui, d: SObjectSchema, path: string): boolean {
  const steps = path.split('.');
  let at = d;
  for (const step of steps.slice(0, -1)) {
    const to = findRelationship(at, step)?.referenceTo?.[0];
    const next = to ? describeOf(ui, to) : undefined;
    if (!next) return false;
    at = next;
  }
  return !!(fieldOf(at, steps.at(-1)!) ?? findRelationship(at, steps.at(-1)!));
}

function pickerOf(ui: Ui, request: Args): Picker {
  const given = objectName(ui, request.objectApiName);
  if (!describeOf(ui, given)) throw readError(400, 'ERR_RP003', `The record picker has no object ${given}`);
  const d = readableObject(ui, given);
  const [name] = nameFields(d);
  if (!name) return gap(ui, `a record picker of ${d.name}, which has no name field`);

  const unknown: string[] = [];
  const readable = (path: string): boolean => {
    try {
      pathField(ui, d, path);
      return true;
    } catch (err) {
      if (err instanceof NoSuchColumn && !names(ui, d, path)) unknown.push(path);
      else if (err instanceof NoSuchColumn) gap(ui, `a record picker's displayInfo or matchingInfo field ${path}, which the user may not read`);
      else if (err instanceof UiError) ui.warn(`the record picker leaves out ${path}: ${(err.error.body as { message: string }[])[0]!.message}`);
      else throw err;
      return false;
    }
  };

  const display = part(request.displayInfo);
  const primary = typeof display.primaryField === 'string' ? display.primaryField : name;
  const [second, ...further] = Array.isArray(display.additionalFields) ? display.additionalFields : [];
  if (further.length) gap(ui, 'a record picker with more than one additional field');
  const paths = [primary, ...(typeof second === 'string' ? [second] : [])].filter(readable);
  const wanted = selectionOf(d);
  for (const path of paths) select(ui, wanted, path.split('.'), false);
  if (fieldOf(d, name)) select(ui, wanted, [name], true);

  const matching = part(request.matchingInfo);
  const listed = Array.isArray(matching.additionalFields) ? matching.additionalFields.map(part) : [];
  const matched = [matching.primaryField ? part(matching.primaryField) : { fieldPath: name }, ...listed].flatMap(({ fieldPath, mode }) => {
    if (typeof fieldPath !== 'string') return gap(ui, `matchingInfo without a fieldPath`);
    if (mode !== undefined && mode !== 'contains' && mode !== 'startsWith') return gap(ui, `the matching mode ${JSON.stringify(mode)}`);
    if (!readable(fieldPath)) return [];
    const field = pathField(ui, d, fieldPath);
    if (!['string', 'picklist', 'combobox', 'phone', 'email', 'url', 'textarea'].includes(field.type) || (field.type === 'textarea' && (field.length ?? 0) > 255)) {
      return gap(ui, `a search that matches the ${field.type} field ${fieldPath}`);
    }
    return [{ fieldPath, start: mode === 'startsWith' ? '' : '%' }];
  });
  const binds: Binds = new Map();

  const textOf = (record: UiRecord, path: string): string => {
    let fields = record.fields as { [name: string]: any };
    const steps = path.split('.');
    for (const step of steps.slice(0, -1)) fields = fields[Object.keys(fields).find((k) => k.toLowerCase() === step.toLowerCase()) ?? step]?.value?.fields ?? {};
    const last = steps.at(-1)!.toLowerCase();
    const found = Object.entries(fields).find(([k]) => k.toLowerCase() === last)?.[1];
    return String(found?.displayValue ?? found?.value ?? '');
  };

  return {
    d,
    refuseUnknownFields: () => {
      if (unknown.length) throw readError(400, 'ERR_RP008', `The record picker's search names no field of ${d.name}: ${unknown.join(', ')}`);
    },
    matches: (term) => {
      const escaped = term.replace(/[\\%_]/g, '\\$&');
      return matched.map(({ fieldPath, start }) => `${fieldPath} LIKE ${bound(binds, `${start}${escaped}%`)}`);
    },
    filter: filterCondition(ui, d, binds, request.filter),
    binds,
    wanted,
    shown: (record) => {
      if (unknown.length) gap(ui, `a record picker's value with a displayInfo or matchingInfo field that is none`);
      const additional = typeof second === 'string' && paths.includes(second) ? textOf(record, second) : '';
      const { id } = record;
      return { id, primary: (paths.includes(primary) && textOf(record, primary)) || textOf(record, name) || id, ...(additional && { additional }) };
    },
  };
}

export function searchRecords(ui: Ui, request: Args): Json {
  if (request.recent === true) return gap(ui, 'the recently viewed records an empty record picker offers: type to search');
  const picker = pickerOf(ui, request);
  picker.refuseUnknownFields();
  const term = typeof request.searchTerm === 'string' && request.searchTerm.trim() ? request.searchTerm : '';
  const matches = term ? picker.matches(term) : [];
  if (term && !matches.length) return { records: [] };
  const conditions = [matches.length ? matches.join(' OR ') : undefined, picker.filter].flatMap((c) => (c ? `(${c})` : []));
  const tail = `${conditions.length ? `WHERE ${conditions.join(' AND ')} ` : ''}ORDER BY Id LIMIT ${OFFERED}`;
  return { records: readRecords(ui, picker.wanted, tail, picker.binds).map(picker.shown) };
}

export function pickedRecord(ui: Ui, request: Args): Json {
  const picker = pickerOf(ui, request);
  const { d } = picker;
  let record: Shown | null = null;
  if (request.recordId) {
    const stored = storedOf(ui, request.recordId);
    if (!stored || describeOf(ui, stored.describe.name)?.name !== d.name) gap(ui, `the record picker's error for a value that is no ${d.name} record`);
    record = picker.shown(readRecord(ui, picker.wanted, stored!.id));
  }
  const motif = d.name.endsWith('__c') ? ui.layouts.tabMotif(d.name) : undefined;
  const number = /^Custom(\d+):/.exec(motif ?? '')?.[1];
  return { object: { apiName: d.name, label: d.label ?? d.name, labelPlural: d.labelPlural ?? d.label ?? d.name, ...(number && { iconName: `custom:custom${number}` }) }, record };
}
