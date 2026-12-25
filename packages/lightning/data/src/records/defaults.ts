// The wire adapter getRecordCreateDefaults: a new record's layout, its default values and the object infos they name.
import { findRelationship, newSObject, ref, sobjectOf } from '@napex/apex-model';
import type { FieldSchema, SObjectSchema } from '@napex/schema';
import { orgRun, saveHost } from '@napex/apex-classes/apex-host';
import { describeDefault, runningUserId } from '@napex/org/records';
import { loadFieldDefaults } from '@napex/org/saving';
import type { Json } from '../shapes.ts';
import { constituentsOf, refuseCustomAddress } from './compound.ts';
import { canSee, fieldName, fieldOf, gap, objectName, type Args, type Ui } from '../context.ts';
import { readError, UiError } from '../errors.ts';
import { referencedInfos } from './referenced.ts';
import { namesOnLayout, pageLayoutShape } from '../layouts/layout-shape.ts';
import { objectInfo, readableObject } from '../object-info.ts';
import { readRecord, storedOf } from './record.ts';
import { recordTypeInfo, recordTypesOf } from '../picklists/record-types.ts';
import { select, selectionOf } from './selection.ts';
import { fieldValueOf } from './values.ts';

function relationshipValue(ui: Ui, id: Json | undefined, polymorphic: boolean): { value: Json; displayValue: string | null } {
  const empty = { value: null, displayValue: null };
  const stored = storedOf(ui, id);
  const d = stored && (ui.ctx.sobject(stored.describe.name) as SObjectSchema | undefined);
  if (!stored || !d || !ui.access.canObject(d, 'read')) return empty;
  const wanted = selectionOf(d);
  for (const name of ['Id', ...d.fields.filter((f) => f.name === 'Name').map((f) => f.name)]) select(ui, wanted, [name], true);
  try {
    const record = readRecord(ui, wanted, stored.id);
    const name = record.fields.Name as { value: Json } | undefined;
    const shown = polymorphic ? { ...record, apiName: 'Name', lastModifiedById: null, lastModifiedDate: null, systemModstamp: null } : record;
    return { value: shown, displayValue: typeof name?.value === 'string' ? name.value : null };
  } catch (err) {
    if (!(err instanceof UiError)) throw err;
    return empty;
  }
}

export function getRecordCreateDefaults(ui: Ui, request: Args): Json {
  const d = readableObject(ui, objectName(ui, request.objectApiName));
  if (!ui.access.canObject(d, 'create')) gap(ui, `the error of getRecordCreateDefaults of an object the user may not create`);
  const types = recordTypesOf(ui, d);
  const type = types.find((t) => (request.recordTypeId ? t.id.slice(0, 15) === String(request.recordTypeId).slice(0, 15) : t.isDefault));
  if (!type?.available) throw readError(400, 'INVALID_CROSS_REFERENCE_KEY', `The record type ${String(request.recordTypeId)} is not available for ${d.name}`);
  const layout = pageLayoutShape(ui, d, { recordTypeId: type.id, layoutType: 'Full', mode: 'Create' });

  const blank = newSObject(d);
  const state = sobjectOf(blank)!;
  if (!type.master) {
    const field = fieldOf(d, 'RecordTypeId');
    if (field) state.fields.set(field.name.toLowerCase(), { name: field.name, value: { t: 'String', v: type.id } });
  }
  loadFieldDefaults(saveHost(ui.ctx), ref(blank), type.master ? null : type.type!);
  const owner = fieldOf(d, 'OwnerId');
  if (owner && !state.fields.get(owner.name.toLowerCase())?.value) state.fields.set(owner.name.toLowerCase(), { name: owner.name, value: describeDefault(owner, runningUserId(orgRun(ui.ctx)))! });

  const onLayout = namesOnLayout(layout);
  const extra = (Array.isArray(request.optionalFields) ? request.optionalFields : []).map((given) => fieldName(ui, given)).flatMap(({ path }) => (path.length === 1 ? path : []));
  const names = [...new Set([...[...onLayout, ...extra].flatMap((name) => constituentsOf(d, name)), 'OwnerId'])];
  const fields: { [name: string]: Json } = {};
  const referenced = new Set<string>();
  for (const name of names) {
    refuseCustomAddress(ui, d, name);
    const f: FieldSchema | undefined = fieldOf(d, name);
    if (!f || !canSee(ui, d, f)) continue;
    const held = fieldValueOf(ui, f, state.fields.get(f.name.toLowerCase())?.value ?? null);
    fields[f.name] = held;
    if (f.relationshipName && findRelationship(d, f.relationshipName)) fields[f.relationshipName] = relationshipValue(ui, held.value, (f.referenceTo?.length ?? 0) > 1);
    for (const target of (f.relationshipName && findRelationship(d, f.relationshipName) ? f.referenceTo : undefined) ?? []) {
      const found = ui.ctx.sobject(target, { describing: true });
      if (found && ui.access.canObject(found, 'read')) referenced.add(found.name);
    }
  }
  return {
    layout,
    objectInfos: { [d.name]: objectInfo(ui, d.name), ...referencedInfos(d, [...referenced]) },
    record: {
      apiName: d.name,
      childRelationships: {},
      fields,
      id: null,
      lastModifiedById: null,
      lastModifiedDate: null,
      recordTypeId: type.id,
      recordTypeInfo: types.length > 1 ? recordTypeInfo(type) : null,
      systemModstamp: null,
    },
  };
}
