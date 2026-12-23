// The wire adapters getRecord and getRecords: the fields and layouts asked for, one record each.
// getRecords answers `{hasErrors, results: [{statusCode, result}]}` (BatchRepresentation, @salesforce/lds-adapters-uiapi).

import type { SObjectSchema } from '@napex/mirror';
import type { Json } from '../live-org.ts';
import { canRead, describeOf, fieldName, gap, type Args, type Ui } from './context.ts';
import { notFound, readError, UiError } from './errors.ts';
import { readRecord, storedOf, type UiRecord } from './record.ts';
import { select, selectionOf, type Selection } from './selection.ts';

const list = (given: Json | undefined): Json[] => (given === undefined || given === null ? [] : Array.isArray(given) ? given : [given]);

/** The object a record Id is of, readable by the user. */
function objectOfRecord(ui: Ui, id: Json | undefined): SObjectSchema {
  const stored = storedOf(ui, id);
  const d = stored && describeOf(ui, stored.describe.name);
  if (!d) throw notFound();
  if (!canRead(ui, d)) throw readError(403, 'INSUFFICIENT_ACCESS', `You do not have access to ${d.name}`);
  return d;
}

/** The fields of the request's layouts, then `fields` and `optionalFields`, over one selection. */
export function wantedOf(ui: Ui, d: SObjectSchema, request: Args, recordTypeId: string | undefined): Selection {
  const wanted = selectionOf(d);
  const named = (given: Json | undefined, optional: boolean) => {
    for (const item of list(given)) {
      const { object, path } = fieldName(ui, item);
      if (object.toLowerCase() === d.name.toLowerCase()) select(ui, wanted, path, optional);
      else if (!optional) throw readError(400, 'INVALID_FIELD', `The field ${object}.${path.join('.')} is not a field of ${d.name}, the object of the record`);
    }
  };
  const layoutTypes = list(request.layoutTypes).map(String);
  // `modes` is not looked at: every mode takes its fields from the same layout in source, and what one changes of them in the org is not recorded.
  for (const layoutType of layoutTypes) {
    for (const field of ui.layouts.fieldsOf(ui, d, layoutType, recordTypeId)) select(ui, wanted, field, true);
  }
  // The code and message as the test data of the base record form components has them.
  if (!layoutTypes.length && !list(request.fields).length && !list(request.optionalFields).length) throw readError(400, 'INVALID_INPUT_COMBINATION', "Must provide either 'fields' or 'layoutTypes'.");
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
        results.push({ statusCode: err.error.status, result: err.error.body });
      }
    }
  }
  return { hasErrors: results.some((r) => r.statusCode !== 200), results };
}
