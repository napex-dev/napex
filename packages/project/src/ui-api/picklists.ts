// The wire adapters getPicklistValues and getPicklistValuesByRecordType: a record type's values, its default, and what controls a dependent value.
// The keys are those of the picklist test data of trailheadapps/lwc-recipes. What a dependent picklist and a record type's assignment give is not recorded.

import type { RecordType } from '@napex/plugin-api';
import type { FieldSchema, PicklistEntry, SObjectSchema } from '@napex/mirror';
import type { Json } from '../live-org.ts';
import { canSee, fieldName, fieldOf, gap, objectName, type Args, type Ui } from './context.ts';
import { notFound, readError } from './errors.ts';
import { readableObject } from './object-info.ts';
import { recordTypesOf, type UserRecordType } from './record-types.ts';

const isPicklist = (f: FieldSchema): boolean => f.type === 'picklist' || f.type === 'multipicklist' || f.type === 'combobox';

function typeOf(ui: Ui, d: SObjectSchema, id: Json | undefined): UserRecordType {
  const found = recordTypesOf(ui, d).find((t) => typeof id === 'string' && t.id.slice(0, 15) === id.slice(0, 15));
  if (!found) throw readError(400, 'INVALID_CROSS_REFERENCE_KEY', `${d.name} has no record type ${String(id)}`);
  return found;
}

/** The active values the record type assigns the field; every active one for Master and for a record type whose source lists none. */
function assigned(ui: Ui, f: FieldSchema, type: RecordType | undefined, master: boolean): PicklistEntry[] {
  if (!f.picklist?.length) gap(ui, `the values of the picklist ${f.name}, which the schema does not hold`);
  const active = f.picklist!.filter((p) => p.active);
  if (master) return active;
  const listed = type?.picklistValues?.[f.name];
  if (!listed) {
    ui.warn(`the record type ${type?.developerName} lists no values of ${f.name} in the schema: every active one is given`);
    return active;
  }
  return active.filter((p) => listed.includes(p.value));
}

/** Whether the value is offered under the controlling value: what source lists, else the bit of the describe's `validFor` bitmap at its place. */
function controlledBy(ui: Ui, field: FieldSchema, entry: PicklistEntry, controlling: string, index: number): boolean {
  if (entry.controlledBy) return entry.controlledBy.includes(controlling);
  if (entry.validFor === undefined) return gap(ui, `which values of ${field.controllerName} the value ${entry.value} of ${field.name} belongs to`);
  const bytes = Buffer.from(entry.validFor, 'base64');
  return ((bytes[index >> 3] ?? 0) & (0x80 >> (index % 8))) !== 0;
}

function valuesOf(ui: Ui, d: SObjectSchema, f: FieldSchema, type: UserRecordType): Json {
  const entries = assigned(ui, f, type.type, type.master);
  let controllerValues: { [value: string]: number } = {};
  let validFor = (_entry: PicklistEntry): number[] => [];
  if (f.controllerName) {
    const controller = fieldOf(d, f.controllerName);
    if (!controller) gap(ui, `the controlling field ${f.controllerName} of ${f.name}`);
    const checkbox = controller!.type === 'boolean';
    const all = checkbox ? ['false', 'true'] : (controller!.picklist ?? []).map((p) => p.value);
    const offered = checkbox ? all : assigned(ui, controller!, type.type, type.master).map((p) => p.value);
    controllerValues = Object.fromEntries(offered.map((value, i) => [value, i]));
    // Source names a checkbox's two values `unchecked` and `checked` (Metadata API, ValueSettings).
    const inSource = (value: string) => (checkbox ? (value === 'true' ? 'checked' : 'unchecked') : value);
    validFor = (entry) => offered.flatMap((value, i) => (controlledBy(ui, f, entry, inSource(value), all.indexOf(value)) ? [i] : []));
  } else if (f.dependentPicklist) gap(ui, `what controls the dependent picklist ${f.name}`);
  const marked = type.master ? undefined : type.type?.picklistDefaults?.[f.name];
  const shape = (entry: PicklistEntry) => ({ attributes: null, label: entry.label, validFor: validFor(entry), value: entry.value });
  const chosen = entries.find((p) => (marked === undefined ? p.default : p.value === marked));
  // `eTag` and `url` name the org's own resource, and are left out.
  return { controllerValues, defaultValue: chosen ? shape(chosen) : null, values: entries.map(shape) };
}

export function getPicklistValues(ui: Ui, request: Args): Json {
  const { object, path } = fieldName(ui, request.fieldApiName ?? null);
  const d = readableObject(ui, object);
  const f = path.length === 1 ? fieldOf(d, path[0]!) : undefined;
  if (!f || !canSee(ui, d, f)) throw notFound();
  if (!isPicklist(f)) throw readError(400, 'INVALID_FIELD', `${d.name}.${f.name} is not a picklist`);
  return valuesOf(ui, d, f, typeOf(ui, d, request.recordTypeId));
}

export function getPicklistValuesByRecordType(ui: Ui, request: Args): Json {
  const d = readableObject(ui, objectName(ui, request.objectApiName));
  const type = typeOf(ui, d, request.recordTypeId);
  const picklists = d.fields.filter((f) => isPicklist(f) && canSee(ui, d, f));
  const known = picklists.filter((f) => f.picklist?.length);
  if (known.length < picklists.length) ui.warn(`the schema holds no values of ${picklists.filter((f) => !f.picklist?.length).map((f) => f.name).join(', ')}: left out`);
  return { picklistFieldValues: Object.fromEntries(known.map((f) => [f.name, valuesOf(ui, d, f, type)])) };
}
