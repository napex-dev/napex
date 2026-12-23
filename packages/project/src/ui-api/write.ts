// createRecord, updateRecord and deleteRecord: the user's access checked as the UI API does, then the org's own save.
// Which access check the org makes first, and how it reads a form's text, is not recorded.

import { newSObject, setField, sobjectOf, type ApexObject, type ApexType, type SObjectDescribe } from '@napex/plugin-api';
import type { FieldSchema, SObjectSchema } from '@napex/mirror';
import { fromAuraJson, saveChecked } from '@napex/stdlib';
import type { Json } from '../live-org.ts';
import { canSee, canSet, fieldOf, gap, labelOf, nameFields, objectName, type Args, type Ui } from './context.ts';
import { notFound, SavedUiError, UiError, writeError, type SaveError } from './errors.ts';
import { readableObject } from './object-info.ts';
import { readRecord, storedOf, type UiRecord } from './record.ts';
import { select, selectionOf } from './selection.ts';

type Verb = 'create' | 'update' | 'delete';

const TYPES: { [type: string]: string } = { boolean: 'Boolean', int: 'Integer', double: 'Decimal', currency: 'Decimal', percent: 'Decimal', date: 'Date', datetime: 'Datetime', time: 'Time', reference: 'Id', id: 'Id' };

const failWith = (ui: Ui, verb: Verb, d: SObjectDescribe, errors: SaveError[]): never => {
  throw writeError(verb, errors, (name) => {
    const f = fieldOf(d, name);
    return f ? labelOf(ui, d, f) : name;
  });
};

/** A value as a component gives it: a form's text for a number or a checkbox is read as one, and an empty text is null. */
function valueOf(ui: Ui, field: FieldSchema, given: Json) {
  if (given === '' || given === null) return null;
  const type: ApexType = { name: TYPES[field.type] ?? 'String', args: [] };
  let json = given;
  if (typeof json === 'string' && ['Integer', 'Decimal'].includes(type.name) && /^\s*-?(\d+\.?\d*|\.\d+)\s*$/.test(json)) json = Number(json);
  if (typeof json === 'string' && type.name === 'Boolean' && /^(true|false)$/.test(json)) json = json === 'true';
  return fromAuraJson(ui.ctx, json, type, field.name);
}

/** The record to save: the object and the verb allowed, and every field one the user may set. */
function recordOf(ui: Ui, verb: 'create' | 'update', d: SObjectSchema, fields: Args): ApexObject {
  if (!ui.access.canObject(d, verb === 'create' ? 'create' : 'edit')) {
    failWith(ui, verb, d, [{ code: 'INSUFFICIENT_ACCESS', message: `You may not ${verb === 'create' ? 'create' : 'edit'} ${d.name} records`, fields: [] }]);
  }
  const record = newSObject(d);
  const errors: SaveError[] = [];
  for (const [name, given] of Object.entries(fields)) {
    if (name === 'Id' && verb === 'update') continue;
    const f = fieldOf(d, name);
    if (!f) {
      if (d.partial) gap(ui, `the field ${name} of ${d.name}, whose fields are only partly known`);
      errors.push({ code: 'INVALID_FIELD', message: `No such column '${name}' on entity '${d.name}'`, fields: [] });
    } else if (!(verb === 'create' ? f.createable : f.updateable) || !canSet(ui, d, f)) {
      errors.push({ code: 'INVALID_FIELD_FOR_INSERT_UPDATE', message: `Unable to create/update fields: ${f.name}. Please check the security settings of this field and verify that it is read/write for your profile or permission set.`, fields: [f.name] });
    } else {
      setField(sobjectOf(record)!, f, valueOf(ui, f, given));
    }
  }
  if (errors.length) failWith(ui, verb, d, errors);
  return record;
}

/** Saves one record as the org does, triggers, rules and flows included; gives its Id. */
function save(ui: Ui, verb: Verb, d: SObjectDescribe, record: ApexObject): string {
  const [result] = saveChecked(ui.ctx, { verb: verb === 'create' ? 'insert' : verb, rows: [record], allOrNone: false, entry: 'statement' });
  if (result!.errors.length) failWith(ui, verb, d, result!.errors.map((e) => ({ code: e.code, message: e.message, fields: e.fields })));
  return result!.id!;
}

/** The saved record with the fields that were sent and its name, as far as the user may read them; undefined when the save took it out of their sight. Which fields the org answers with is not recorded. */
function saved(ui: Ui, d: SObjectSchema, id: string, fields: Args): UiRecord | undefined {
  const wanted = selectionOf(d);
  for (const name of [...nameFields(d), ...Object.keys(fields)]) {
    const f = fieldOf(d, name);
    if (f && f.name !== 'Id' && canSee(ui, d, f)) select(ui, wanted, [f.name], true);
  }
  try {
    return readRecord(ui, wanted, id);
  } catch (err) {
    if (err instanceof UiError && err.error.status === 403) return undefined;
    throw err;
  }
}

const inputOf = (ui: Ui, request: Args): { apiName: Json | undefined; fields: Args } => {
  const input = request.recordInput as Args | undefined;
  if (!input || typeof input.fields !== 'object' || !input.fields) return gap(ui, 'a record input without fields');
  if (input.allowSaveOnDuplicate) return gap(ui, 'allowSaveOnDuplicate');
  return { apiName: input.apiName, fields: input.fields as Args };
};

export function createRecord(ui: Ui, request: Args): UiRecord {
  const { apiName, fields } = inputOf(ui, request);
  const d = readableObject(ui, objectName(ui, apiName));
  const id = save(ui, 'create', d, recordOf(ui, 'create', d, fields));
  const record = saved(ui, d, id, fields);
  if (record) return record;
  ui.warn(`${d.name} ${id} was saved, but the user may not read it, so it is answered without fields; what the org answers is not recorded`);
  return { apiName: d.name, childRelationships: {}, fields: {}, id };
}

/** The stored record a write names, and its describe. */
function target(ui: Ui, id: Json | undefined): { d: SObjectSchema; id: string } {
  const stored = storedOf(ui, id);
  if (!stored) throw notFound();
  return { d: readableObject(ui, stored.describe.name), id: stored.id };
}

export function updateRecord(ui: Ui, request: Args): UiRecord {
  const { fields } = inputOf(ui, request);
  const { d, id } = target(ui, fields.Id);
  const since = (request.clientOptions as Args | undefined)?.ifUnmodifiedSince;
  const modified = storedOf(ui, id)!.fields.get('lastmodifieddate')?.value;
  if (since && modified && Date.parse(ui.ctx.toString(modified).replace(' ', 'T') + 'Z') > Date.parse(String(since))) gap(ui, 'the error of updateRecord with ifUnmodifiedSince on a record changed since');
  const record = recordOf(ui, 'update', d, fields);
  setField(sobjectOf(record)!, fieldOf(d, 'Id')!, { t: 'String', v: id });
  save(ui, 'update', d, record);
  const answer = saved(ui, d, id, fields);
  if (answer) return answer;
  // The UI API reference, "Update a Record", `handleOwnerChange`: the update completes and the resource answers 404.
  ui.warn(`${d.name} ${id} was saved, but the user may no longer read it, so the answer is 404 as the UI API reference says of its record resource; what updateRecord gives a component is not recorded`);
  throw new SavedUiError(404, notFound().error.body);
}

export function deleteRecord(ui: Ui, request: Args): null {
  const { d, id } = target(ui, request.recordId);
  if (!ui.access.canObject(d, 'delete')) failWith(ui, 'delete', d, [{ code: 'INSUFFICIENT_ACCESS_OR_READONLY', message: 'insufficient access rights on object id', fields: [] }]);
  const record = newSObject(d);
  setField(sobjectOf(record)!, fieldOf(d, 'Id')!, { t: 'String', v: id });
  save(ui, 'delete', d, record);
  return null;
}
