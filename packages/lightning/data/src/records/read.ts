// The wire adapters getRecord and getRecords: the fields and layouts asked for, one record each.
import type { SObjectSchema } from '@napex/schema';
import type { Json } from '../shapes.ts';
import { fieldName, gap, type Args, type Ui } from '../context.ts';
import { notFound, readError, UiError } from '../errors.ts';
import { readableObject } from '../object-info.ts';
import { readRecord, storedOf, type UiRecord } from './record.ts';
import { constituentsOf } from './compound.ts';
import { select, selectionOf, type Selection } from './selection.ts';

const list = (given: Json | undefined): Json[] => (given === undefined || given === null ? [] : Array.isArray(given) ? given : [given]);

function objectOfRecord(ui: Ui, id: Json | undefined): SObjectSchema {
  const stored = storedOf(ui, id);
  if (!stored) throw notFound();
  return readableObject(ui, stored.describe.name);
}

function othersNamed(ui: Ui, d: SObjectSchema, request: Args): string[] {
  const objects = [...list(request.fields), ...list(request.optionalFields)].map((item) => fieldName(ui, item).object);
  return [...new Set(objects.filter((object) => object.toLowerCase() !== d.name.toLowerCase()))];
}

function layoutFields(ui: Ui, d: SObjectSchema, request: Args, recordTypeId: string | undefined): string[][] {
  const modes = list(request.modes).map(String);
  const creating = modes.length === 1 && modes[0] === 'Create';
  return list(request.layoutTypes)
    .map(String)
    .flatMap((layoutType) => ui.layouts.fieldsOf(ui, d, layoutType, recordTypeId))
    .filter(([first, second]) => !creating || d.fields.some((f) => (second ? f.relationshipName === first : f.name === first) && f.createable));
}

function locatedIn(d: SObjectSchema, name: string): string[][] {
  const type = d.fields.find((f) => f.name.toLowerCase() === name.toLowerCase())?.type;
  return (type === 'address' || type === 'location' ? constituentsOf(d, name) : [name]).map((part) => [part]);
}

function wantedOf(ui: Ui, d: SObjectSchema, request: Args, recordTypeId: string | undefined): Selection {
  const wanted = selectionOf(d);
  if (![request.layoutTypes, request.fields, request.optionalFields].some((given) => list(given).length)) throw readError(400, 'INVALID_INPUT_COMBINATION', "Must provide at least one of the parameters - 'fields', 'layoutTypes', 'optionalFields'.");
  const required = list(request.fields).map((item) => fieldName(ui, item).object);
  if (required.some((object) => object.toLowerCase() !== d.name.toLowerCase())) {
    const [other, ...more] = othersNamed(ui, d, request);
    if (more.length) gap(ui, 'the message for fields of several objects the record is not of');
    throw readError(400, 'INVALID_INPUT', `The "fields" query string parameter contained object api names that do not correspond to the api names of any of the requested record ids. The requested object api names were: [${other}], while the requested records had object types: [${d.name}]`);
  }
  for (const field of layoutFields(ui, d, request, recordTypeId)) select(ui, wanted, field, true);
  const named = (given: Json | undefined, optional: boolean) => {
    for (const item of list(given)) {
      const { object, path } = fieldName(ui, item);
      if (object.toLowerCase() !== d.name.toLowerCase()) continue;
      for (const step of path.length === 1 ? locatedIn(d, path[0]!) : [path]) select(ui, wanted, step, optional);
    }
  };
  named(request.fields, false);
  named(request.optionalFields, true);
  return wanted;
}

export function getRecord(ui: Ui, request: Args): UiRecord {
  const d = objectOfRecord(ui, request.recordId);
  const typeId = storedOf(ui, request.recordId)!.fields.get('recordtypeid')?.value;
  return readRecord(ui, wantedOf(ui, d, request, typeId?.t === 'String' ? typeId.v : undefined), storedOf(ui, request.recordId)!.id);
}

export function getRecords(ui: Ui, request: Args): Json {
  const results: { statusCode: number; result: Json }[] = [];
  for (const entry of list(request.records) as Args[]) {
    for (const recordId of list(entry.recordIds)) {
      try {
        results.push({ statusCode: 200, result: getRecord(ui, { ...entry, recordId }) });
      } catch (err) {
        if (!(err instanceof UiError)) throw err;
        results.push({ statusCode: err.error.status, result: err.error.status === 404 ? readError(404, 'NOT_FOUND', 'Resource not found.').error.body : err.error.body });
      }
    }
  }
  return { hasErrors: results.some((r) => r.statusCode !== 200), results };
}
