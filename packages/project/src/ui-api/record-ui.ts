// The wire adapter getRecordUi, which the record forms read: records, their object infos and the layouts of source.
// The keys are those of RecordUiRepresentation (@salesforce/lds-adapters-uiapi).

import { NotImplementedError } from '@napex/plugin-api';
import type { FieldSchema, SObjectSchema } from '@napex/mirror';
import type { Json } from '../live-org.ts';
import { constituentsOf } from './compound.ts';
import { canRead, canSee, describeOf, fieldName, fieldOf, type Args, type Ui } from './context.ts';
import { notFound, readError } from './errors.ts';
import { compactLayoutShape, pageLayoutShape, type LayoutRequest } from './layout-shape.ts';
import { objectInfo } from './object-info.ts';
import { getRecord } from './read.ts';
import { storedOf } from './record.ts';
import { defaultRecordTypeId } from './record-types.ts';

const list = (given: Json | undefined): Json[] => (given === undefined || given === null ? [] : Array.isArray(given) ? given : [given]);

/** The parent's name is read with a lookup, as the record's layout shows it. */
function parentName(ui: Ui, d: SObjectSchema, f: FieldSchema): string[] {
  if (!f.relationshipName || !canSee(ui, d, f)) return [];
  const named = f.referenceTo?.some((target) => ui.ctx.sobject(target)?.fields.some((other) => other.name === 'Name'));
  // The Id too: the form code reads it off the nested record.
  return named ? [`${f.relationshipName}.Id`, `${f.relationshipName}.Name`] : [];
}

/** The fields asked for of this object, with a compound field as its constituents. */
function fieldsOf(ui: Ui, d: SObjectSchema, given: Json | undefined): string[] {
  return list(given).flatMap((entry) => {
    const { object, path } = fieldName(ui, entry);
    if (object.toLowerCase() !== d.name.toLowerCase()) return [];
    const names = path.length === 1 ? constituentsOf(d, path[0]!) : [path.join('.')];
    return names.flatMap((name) => {
      const f = fieldOf(d, name);
      return [`${d.name}.${name}`, ...(f ? parentName(ui, d, f).map((n) => `${d.name}.${n}`) : [])];
    });
  });
}

/** The layout, when source has one; a form that names its own fields does without it. */
function layoutOf(ui: Ui, d: SObjectSchema, at: LayoutRequest): { [key: string]: Json } | undefined {
  try {
    return at.layoutType === 'Compact' ? compactLayoutShape(ui, d, at) : pageLayoutShape(ui, d, at);
  } catch (err) {
    if (!(err instanceof NotImplementedError)) throw err;
    ui.warn(`no ${at.layoutType} layout is given: ${err.message}`);
    return undefined;
  }
}

export function getRecordUi(ui: Ui, request: Args): Json {
  const records: { [id: string]: Json } = {};
  const objectInfos: { [name: string]: Json } = {};
  const layouts: { [object: string]: { [recordTypeId: string]: { [type: string]: { [mode: string]: Json } } } } = {};
  const layoutTypes = list(request.layoutTypes).map(String);
  const modes = list(request.modes).map(String);
  for (const recordId of list(request.recordIds)) {
    const stored = storedOf(ui, recordId);
    const d = stored && describeOf(ui, stored.describe.name);
    if (!stored || !d) throw notFound();
    if (!canRead(ui, d)) throw readError(403, 'INSUFFICIENT_ACCESS', `You do not have access to ${d.name}`);
    const typeValue = stored.fields.get('recordtypeid')?.value;
    const recordTypeId = typeValue?.t === 'String' ? typeValue.v : defaultRecordTypeId(ui, d)!;
    const onLayout: string[] = [];
    for (const layoutType of layoutTypes) {
      for (const mode of modes.length ? modes : ['View']) {
        const layout = layoutOf(ui, d, { recordTypeId, layoutType, mode });
        if (!layout) continue;
        ((((layouts[d.name] ??= {})[recordTypeId] ??= {})[layoutType] ??= {})[mode] = layout);
        for (const section of layout.sections as { layoutRows: { layoutItems: { layoutComponents: { apiName: string }[] }[] }[] }[]) {
          onLayout.push(...section.layoutRows.flatMap((r) => r.layoutItems.map((i) => `${d.name}.${i.layoutComponents[0]!.apiName}`)));
        }
      }
    }
    // Every one is optional: a record shows what of it the user may read.
    const optionalFields = [`${d.name}.Id`, ...fieldsOf(ui, d, [...onLayout, ...list(request.optionalFields)])];
    records[stored.id] = getRecord(ui, { recordId: stored.id, optionalFields });
    objectInfos[d.name] ??= objectInfo(ui, d.name);
  }
  return { layoutUserStates: {}, layouts, objectInfos, records };
}
