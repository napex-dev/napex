// What lightning-record-picker asks the server: the records a search term finds and the record of its value, as the user with their access and sharing.

import type { SObjectSchema } from '@napex/mirror';
import { toAuraJson } from '@napex/stdlib';
import type { Json } from '../live-org.ts';
import { describeOf, fieldOf, gap, nameFields, objectName, type Args, type Ui } from './context.ts';
import { readError, UiError } from './errors.ts';
import { readableObject } from './object-info.ts';
import { bound, filterCondition, pathField, type Binds } from './picker-filter.ts';
import { readRecord, storedOf, type UiRecord } from './record.ts';
import { select, selectionOf } from './selection.ts';

/** How many records a search offers; the org's number is not recorded. */
const OFFERED = 10;

type Shown = { id: string; primary: string; additional?: string };
type Object_ = { [name: string]: Json };

const part = (given: Json | undefined): Object_ => (given && typeof given === 'object' && !Array.isArray(given) ? given : {});

interface Picker {
  d: SObjectSchema;
  /** The condition of the search term, for a term that is not empty. */
  matches(term: string): string[];
  filter: string | undefined;
  /** What the conditions bind. */
  binds: Binds;
  shown(id: string): Shown;
}

/** The request's configuration, checked whole, so that a wrong one is told when the picker loads and not at the first search. */
function pickerOf(ui: Ui, request: Args): Picker {
  const d = readableObject(ui, objectName(ui, request.objectApiName));
  const [name] = nameFields(d);
  if (!name) return gap(ui, `a record picker of ${d.name}, which has no name field`);

  /** Whether the user reads this path; one they do not, or that the object lacks, is left out with a warning. */
  const readable = (path: string): boolean => {
    try {
      pathField(ui, d, path);
      return true;
    } catch (err) {
      if (!(err instanceof UiError)) throw err;
      ui.warn(`the record picker leaves out ${path}: ${(err.error.body as { message: string }[])[0]!.message}`);
      return false;
    }
  };

  const display = part(request.displayInfo);
  const primary = typeof display.primaryField === 'string' ? display.primaryField : name;
  // The reference: additionalFields holds one field.
  const [second] = Array.isArray(display.additionalFields) ? display.additionalFields : [];
  const paths = [primary, ...(typeof second === 'string' ? [second] : [])].filter(readable);
  const wanted = selectionOf(d);
  for (const path of paths) select(ui, wanted, path.split('.'), false);
  // The name is always there to show, and a record is read by at least one field.
  if (fieldOf(d, name)) select(ui, wanted, [name], true);

  const matching = part(request.matchingInfo);
  const listed = Array.isArray(matching.additionalFields) ? matching.additionalFields.map(part) : [];
  const matched = [matching.primaryField ? part(matching.primaryField) : { fieldPath: name }, ...listed].flatMap(({ fieldPath, mode }) => {
    if (typeof fieldPath !== 'string') return gap(ui, `matchingInfo without a fieldPath`);
    if (mode !== undefined && mode !== 'contains' && mode !== 'startsWith') return gap(ui, `the matching mode ${JSON.stringify(mode)}`);
    if (!readable(fieldPath)) return [];
    const field = pathField(ui, d, fieldPath);
    // What SOQL's LIKE takes; the reference says encrypted fields are not searched.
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
    matches: (term) => {
      const escaped = term.replace(/[\\%_]/g, '\\$&');
      return matched.map(({ fieldPath, start }) => `${fieldPath} LIKE ${bound(binds, `${start}${escaped}%`)}`);
    },
    filter: filterCondition(ui, d, binds, request.filter),
    binds,
    shown: (id) => {
      const record = readRecord(ui, wanted, id);
      const additional = typeof second === 'string' && paths.includes(second) ? textOf(record, second) : '';
      return { id, primary: (paths.includes(primary) && textOf(record, primary)) || textOf(record, name) || id, ...(additional && { additional }) };
    },
  };
}

export function searchRecords(ui: Ui, request: Args): Json {
  const picker = pickerOf(ui, request);
  const term = typeof request.searchTerm === 'string' ? request.searchTerm.trim() : '';
  const matches = term ? picker.matches(term) : [];
  if (term && !matches.length) return { records: [] };
  const conditions = [matches.length ? matches.join(' OR ') : undefined, picker.filter].flatMap((c) => (c ? `(${c})` : []));
  const [name] = nameFields(picker.d);
  const soql = `SELECT Id FROM ${picker.d.name}${conditions.length ? ` WHERE ${conditions.join(' AND ')}` : ''} ORDER BY ${name} LIMIT ${OFFERED}`;
  const rows = toAuraJson(ui.ctx, ui.ctx.query(soql, picker.binds)) as { Id: string }[];
  return { records: rows.map((row) => picker.shown(row.Id)) };
}

/** The picker as it loads, and the record of `recordId` when there is one. */
export function pickedRecord(ui: Ui, request: Args): Json {
  const picker = pickerOf(ui, request);
  const { d } = picker;
  let record: Shown | null = null;
  if (request.recordId) {
    const stored = storedOf(ui, request.recordId);
    if (!stored || describeOf(ui, stored.describe.name)?.name !== d.name) throw readError(404, 'NOT_FOUND', `${JSON.stringify(request.recordId)} is no ${d.name} record`);
    record = picker.shown(stored.id);
  }
  return { object: { apiName: d.name, label: d.label ?? d.name, labelPlural: d.labelPlural ?? d.label ?? d.name }, record };
}
