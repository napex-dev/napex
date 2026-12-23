// The wire adapter getRecordCreateDefaults: a new record's layout, its default values and the object infos they name.
// The keys are those of RecordDefaultsRepresentation (@salesforce/lds-adapters-uiapi) and of the getRecordCreateDefaults test data of trailheadapps/lwc-recipes.

import { findRelationship, newSObject, ref, sobjectOf } from '@napex/plugin-api';
import type { FieldSchema, SObjectSchema } from '@napex/mirror';
import { loadFieldDefaults, runningUserId } from '@napex/stdlib';
import type { Json } from '../live-org.ts';
import { constituentsOf } from './compound.ts';
import { canSee, fieldName, fieldOf, objectName, type Args, type Ui } from './context.ts';
import { readError, UiError } from './errors.ts';
import { pageLayoutShape } from './layout-shape.ts';
import { objectInfo, readableObject } from './object-info.ts';
import { readRecord, storedOf } from './record.ts';
import { recordTypeInfo, recordTypesOf } from './record-types.ts';
import { select, selectionOf } from './selection.ts';
import { fieldValueOf } from './values.ts';

/** What a new record holds under a lookup's relationship: the parent with its name, or nulls. */
function relationshipValue(ui: Ui, id: Json | undefined): { value: Json; displayValue: string | null } {
  const empty = { value: null, displayValue: null };
  const stored = storedOf(ui, id);
  const d = stored && (ui.ctx.sobject(stored.describe.name) as SObjectSchema | undefined);
  if (!stored || !d || !ui.access.canObject(d, 'read')) return empty;
  const wanted = selectionOf(d);
  for (const name of ['Id', ...d.fields.filter((f) => f.name === 'Name').map((f) => f.name)]) select(ui, wanted, [name], true);
  try {
    const record = readRecord(ui, wanted, stored.id);
    const name = record.fields.Name as { value: Json } | undefined;
    return { value: record, displayValue: typeof name?.value === 'string' ? name.value : null };
  } catch (err) {
    if (!(err instanceof UiError)) throw err;
    return empty;
  }
}

export function getRecordCreateDefaults(ui: Ui, request: Args): Json {
  const d = readableObject(ui, objectName(ui, request.objectApiName));
  if (!ui.access.canObject(d, 'create')) throw readError(403, 'INSUFFICIENT_ACCESS', `You may not create a ${d.name}`);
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
  loadFieldDefaults(ui.ctx, ref(blank), type.master ? null : type.type!);
  // The new record is the user's own, unless a default says otherwise.
  const owner = fieldOf(d, 'OwnerId');
  if (owner && !state.fields.get(owner.name.toLowerCase())?.value) state.fields.set(owner.name.toLowerCase(), { name: owner.name, value: { t: 'String', v: runningUserId(ui.ctx) } });

  const onLayout = (layout.sections as { layoutRows: { layoutItems: { layoutComponents: { apiName: string }[] }[] }[] }[]).flatMap((s) => s.layoutRows.flatMap((r) => r.layoutItems.map((i) => i.layoutComponents[0]!.apiName)));
  const extra = (Array.isArray(request.optionalFields) ? request.optionalFields : []).map((given) => fieldName(ui, given)).flatMap(({ path }) => (path.length === 1 ? path : []));
  const names = [...new Set([...[...onLayout, ...extra].flatMap((name) => constituentsOf(d, name)), 'OwnerId'])];
  const fields: { [name: string]: Json } = {};
  const infos = new Set([d.name]);
  for (const name of names) {
    const f: FieldSchema | undefined = fieldOf(d, name);
    if (!f || !canSee(ui, d, f)) continue;
    const held = fieldValueOf(ui, f, state.fields.get(f.name.toLowerCase())?.value ?? null);
    fields[f.name] = held;
    if (f.relationshipName && findRelationship(d, f.relationshipName)) fields[f.relationshipName] = relationshipValue(ui, held.value);
    for (const target of (f.relationshipName && findRelationship(d, f.relationshipName) ? f.referenceTo : undefined) ?? []) {
      const found = ui.ctx.sobject(target, { describing: true });
      if (found && ui.access.canObject(found, 'read')) infos.add(found.name);
    }
  }
  return {
    layout,
    objectInfos: Object.fromEntries([...infos].map((name) => [name, objectInfo(ui, name)])),
    record: {
      apiName: d.name,
      childRelationships: {},
      fields,
      id: null,
      lastModifiedById: null,
      lastModifiedDate: null,
      // Master has its Id here, as in the recipes' data of an object without record types.
      recordTypeId: type.id,
      recordTypeInfo: types.length > 1 ? recordTypeInfo(type) : null,
      systemModstamp: null,
    },
  };
}
