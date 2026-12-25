// The wire adapter getRecordUi, which the record forms read: records, their object infos and the layouts of source.
import { NotImplementedError } from '@napex/apex-model';
import type { FieldSchema, SObjectSchema } from '@napex/schema';
import type { Json } from '../shapes.ts';
import { constituentsOf } from '../records/compound.ts';
import { canRead, canSee, describeOf, fieldName, fieldOf, type Args, type Ui } from '../context.ts';
import { notFound, readError } from '../errors.ts';
import { referencedInfos } from '../records/referenced.ts';
import { compactLayoutShape, namesOnLayout, pageLayoutShape, type LayoutRequest } from './layout-shape.ts';
import { objectInfo } from '../object-info.ts';
import { getRecord } from '../records/read.ts';
import { storedOf } from '../records/record.ts';
import { defaultRecordTypeId } from '../picklists/record-types.ts';
import { unrecorded } from '../unrecorded.ts';

const list = (given: Json | undefined): Json[] => (given === undefined || given === null ? [] : Array.isArray(given) ? given : [given]);

function parentName(ui: Ui, d: SObjectSchema, f: FieldSchema): string[] {
  if (!f.relationshipName || !canSee(ui, d, f)) return [];
  const named = f.referenceTo?.some((target) => ui.ctx.sobject(target)?.fields.some((other) => other.name === 'Name'));
  return named ? [`${f.relationshipName}.Id`, `${f.relationshipName}.Name`] : [];
}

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
        onLayout.push(...namesOnLayout(layout).map((name) => `${d.name}.${name}`));
      }
    }
    const optionalFields = [...fieldsOf(ui, d, [...onLayout, ...list(request.optionalFields)])];
    records[stored.id] = getRecord(ui, { recordId: stored.id, optionalFields });
    objectInfos[d.name] ??= objectInfo(ui, d.name);
    const targets = optionalFields.flatMap((path) => fieldOf(d, path.slice(d.name.length + 1))?.referenceTo ?? []);
    for (const [name, info] of Object.entries(referencedInfos(d, targets))) objectInfos[name] ??= info;
  }
  return { layoutUserStates: unrecorded('layoutUserStates'), layouts, objectInfos, records };
}
