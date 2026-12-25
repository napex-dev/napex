// Which fields createRecord and updateRecord answer with: those of the record's page layout as a view shows them (cases uiapi/002, 025 to 030).
import type { FieldSchema, SObjectSchema } from '@napex/schema';
import type { Ui } from '../context.ts';
import { compoundParts } from './compound.ts';
import { canSee, fieldOf, gap, nameFields } from '../context.ts';
import { select, selectionOf, type Selection } from './selection.ts';

const ADDRESS_ANSWERED = new Set(['Street', 'City', 'State', 'PostalCode', 'Country']);
const ADDRESS_NEVER = new Set(['Latitude', 'Longitude', 'GeocodeAccuracy']);
const TIMES: { [field: string]: string } = { CreatedById: 'CreatedDate', LastModifiedById: 'LastModifiedDate' };

function partsAnswered(ui: Ui, d: SObjectSchema, f: FieldSchema): string[] {
  const parts = [...compoundParts(d)].filter(([, part]) => part.of === f.name);
  if (f.type === 'location') return gap(ui, `what a save answers for the location field ${d.name}.${f.name}`);
  if (f.type !== 'address') return parts.length ? parts.map(([name]) => name) : [f.name];
  return parts.flatMap(([name, { component }]) => {
    if (ADDRESS_NEVER.has(component)) return [];
    if (!ADDRESS_ANSWERED.has(component)) return gap(ui, `whether a save answers with ${d.name}.${name}`);
    return [name];
  });
}

export function savedSelection(ui: Ui, d: SObjectSchema, recordTypeId: string | undefined): Selection {
  const wanted = selectionOf(d);
  const add = (path: string[]) => select(ui, wanted, path, true);
  for (const [name] of ui.layouts.fieldsOf(ui, d, 'Full', recordTypeId).filter((path) => path.length === 1)) {
    const field = fieldOf(d, name!);
    if (!field || !canSee(ui, d, field)) continue;
    for (const part of partsAnswered(ui, d, field)) add([part]);
    const [to] = field.referenceTo ?? [];
    if (field.relationshipName && to) {
      const target = ui.ctx.sobject(to);
      for (const shown of target ? nameFields(target).filter((n) => n === 'Name') : []) add([field.relationshipName, shown]);
      add([field.relationshipName, 'Id']);
    }
    if (TIMES[field.name]) add([TIMES[field.name]!]);
  }
  return wanted;
}
