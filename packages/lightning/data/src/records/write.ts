// createRecord, updateRecord and deleteRecord: the user's access checked as the UI API does, then the org's own save.
import { newSObject, setField, sobjectOf, type ApexObject, type ApexType, type SObjectDescribe } from '@napex/apex-model';
import type { FieldSchema, SObjectSchema } from '@napex/schema';
import { fromAuraJson } from '@napex/apex-classes';
import { saveHost } from '@napex/apex-classes/apex-host';
import { saveChecked } from '@napex/org/saving';
import type { Json } from '../shapes.ts';
import { fieldOf, gap, labelOf, objectName, type Args, type Ui } from '../context.ts';
import { notFound, SavedUiError, UiError, unreadableBody, writeError, type SaveError } from '../errors.ts';
import { accessibleObject, readableObject } from '../object-info.ts';
import { readRecord, storedOf, type UiRecord } from './record.ts';
import { refuseCustomAddress } from './compound.ts';
import { savedSelection } from './save-answer.ts';
import { selectionOf } from './selection.ts';

const TYPES: { [type: string]: string } = { boolean: 'Boolean', int: 'Integer', double: 'Decimal', currency: 'Decimal', percent: 'Decimal', date: 'Date', datetime: 'Datetime', time: 'Time', reference: 'Id', id: 'Id' };

const failWith = (ui: Ui, d: SObjectDescribe, errors: SaveError[]): never => {
  throw writeError(errors, (name) => {
    const f = fieldOf(d, name);
    return f ? labelOf(ui, d, f) : name;
  });
};

function valueOf(ui: Ui, field: FieldSchema, given: Json) {
  if (given === '' || given === null) return null;
  const type: ApexType = { name: TYPES[field.type] ?? 'String', args: [] };
  let json = given;
  if (typeof json === 'string' && ['Integer', 'Decimal'].includes(type.name)) {
    if (!/^\s*-?(\d+\.?\d*|\.\d+)\s*$/.test(json)) throw unreadableBody(`Unparseable number: "${json}"`);
    json = Number(json);
  }
  if (typeof json === 'string' && type.name === 'Boolean') throw unreadableBody(`Value for field '${field.name}' is not a boolean, Value: ${json}, Runtime class: java.lang.String`);
  return fromAuraJson(ui.ctx, json, type, field.name);
}

function recordOf(ui: Ui, verb: 'create' | 'update', d: SObjectSchema, fields: Args): ApexObject {
  if (!ui.access.canObject(d, verb === 'create' ? 'create' : 'edit')) {
    gap(ui, `the error of ${verb}Record of an object the user may read but not ${verb === 'create' ? 'create' : 'edit'}`);
  }
  const record = newSObject(d);
  const errors: SaveError[] = [];
  for (const [name, given] of Object.entries(fields)) {
    if (name === 'Id' && verb === 'update') continue;
    refuseCustomAddress(ui, d, name);
    const f = fieldOf(d, name);
    if (!f) {
      if (d.partial) gap(ui, `the field ${name} of ${d.name}, whose fields are only partly known`);
      throw unreadableBody(`Field ${name} does not exist.`);
    } else if (!ui.access.writable(d, f, verb)) {
      errors.push({ code: 'INVALID_FIELD_FOR_INSERT_UPDATE', message: `Unable to create/update fields: ${f.name}. Please check the security settings of this field and verify that it is read/write for your profile or permission set.`, fields: [f.name] });
    } else {
      setField(sobjectOf(record)!, f, valueOf(ui, f, given));
    }
  }
  if (errors.length) failWith(ui, d, errors);
  return record;
}

function save(ui: Ui, verb: 'create' | 'update' | 'delete', d: SObjectDescribe, record: ApexObject): string {
  const [result] = saveChecked(saveHost(ui.ctx), { verb: verb === 'create' ? 'insert' : verb, rows: [record], allOrNone: false, entry: 'statement' });
  if (result!.errors.length > 1 && result!.errors[0]!.added) gap(ui, `${verb}Record refused with several errors a trigger adds`);
  if (result!.errors.length) failWith(ui, d, result!.errors.map((e) => ({ code: e.code, message: e.message, fields: e.fields })));
  return result!.id!;
}

function sees(ui: Ui, d: SObjectSchema, id: string): boolean {
  try {
    readRecord(ui, selectionOf(d), id);
    return true;
  } catch (err) {
    if (err instanceof UiError && err.error.status === 404) return false;
    throw err;
  }
}

function saved(ui: Ui, d: SObjectSchema, id: string): UiRecord {
  if (!sees(ui, d, id)) throw new SavedUiError(404, notFound().error.body);
  const typeId = storedOf(ui, id)!.fields.get('recordtypeid')?.value;
  const wanted = savedSelection(ui, d, typeId?.t === 'String' ? typeId.v : undefined);
  return readRecord(ui, wanted, id);
}

const inputOf = (ui: Ui, request: Args): { apiName: Json | undefined; fields: Args } => {
  const input = request.recordInput as Args | undefined;
  if (!input || typeof input.fields !== 'object' || !input.fields) return gap(ui, 'a record input without fields');
  if (input.allowSaveOnDuplicate) return gap(ui, 'allowSaveOnDuplicate');
  return { apiName: input.apiName, fields: input.fields as Args };
};

function inserted(ui: Ui, request: Args, opened: (ui: Ui, name: string) => SObjectSchema): { d: SObjectSchema; id: string } {
  const { apiName, fields } = inputOf(ui, request);
  const d = opened(ui, objectName(ui, apiName));
  const record = recordOf(ui, 'create', d, fields);
  return { d, id: save(ui, 'create', d, record) };
}

export const setUpRecord = (ui: Ui, request: Args): { id: string } => ({ id: inserted(ui, request, accessibleObject).id });

export function createRecord(ui: Ui, request: Args): UiRecord {
  const { d, id } = inserted(ui, request, readableObject);
  return saved(ui, d, id);
}

function target(ui: Ui, id: Json | undefined): { d: SObjectSchema; id: string } {
  const stored = storedOf(ui, id);
  if (!stored) throw writeError([{ code: 'INVALID_CROSS_REFERENCE_KEY', message: 'invalid cross reference id', fields: [] }], String);
  const d = readableObject(ui, stored.describe.name);
  if (!sees(ui, d, stored.id)) throw noRecordAccess();
  return { d, id: stored.id };
}

const noRecordAccess = (): UiError => writeError([{ code: 'INSUFFICIENT_ACCESS_OR_READONLY', message: 'insufficient access rights on object id', fields: [] }], String);

export function updateRecord(ui: Ui, request: Args): UiRecord {
  const { fields } = inputOf(ui, request);
  const { d, id } = target(ui, fields.Id);
  const since = (request.clientOptions as Args | undefined)?.ifUnmodifiedSince;
  const modified = storedOf(ui, id)!.fields.get('lastmodifieddate')?.value;
  if (since && modified && Date.parse(ui.ctx.toString(modified).replace(' ', 'T') + 'Z') > Date.parse(String(since))) gap(ui, 'the error of updateRecord with ifUnmodifiedSince on a record changed since');
  const record = recordOf(ui, 'update', d, fields);
  setField(sobjectOf(record)!, fieldOf(d, 'Id')!, { t: 'String', v: id });
  save(ui, 'update', d, record);
  return saved(ui, d, id);
}

export function deleteRecord(ui: Ui, request: Args): null {
  const { d, id } = target(ui, request.recordId);
  if (!ui.access.canObject(d, 'delete')) throw noRecordAccess();
  const record = newSObject(d);
  setField(sobjectOf(record)!, fieldOf(d, 'Id')!, { t: 'String', v: id });
  save(ui, 'delete', d, record);
  return null;
}
