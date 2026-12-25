// Which fields of a record a request names, resolved over the describes and the user's access: a required one refuses, an optional one is left out.
import { findRelationship, NotImplementedError, type SObjectDescribe } from '@napex/apex-model';
import type { FieldSchema, SObjectSchema } from '@napex/schema';
import { refuseCustomAddress } from './compound.ts';
import { canRead, canSee, describeOf, fieldOf, gap, type Ui } from '../context.ts';

export class NoSuchColumn extends NotImplementedError {}

export interface Selection {
  d: SObjectSchema;
  fields: Map<string, FieldSchema>;
  parents: Map<string, { lookup: FieldSchema; to: Selection }>;
  implied: Set<string>;
}

export const selectionOf = (d: SObjectSchema): Selection => ({ d, fields: new Map(), parents: new Map(), implied: new Set() });

function targetOf(ui: Ui, lookup: FieldSchema, step: string): SObjectSchema | undefined {
  const targets = (lookup.referenceTo ?? []).flatMap((name) => describeOf(ui, name) ?? []).filter((t) => canRead(ui, t));
  return targets.find((t) => fieldOf(t, step) || findRelationship(t, step)) ?? targets[0];
}

export function select(ui: Ui, at: Selection, path: readonly string[], optional: boolean): void {
  const [step, ...rest] = path;
  const refuse = (of: SObjectDescribe) => {
    if (!optional) throw new NoSuchColumn(`the message of INVALID_FIELD for the column ${path.join('.')} of ${of.name}`, ui.ctx.loc);
  };
  const lookup = rest.length ? (findRelationship(at.d, step!) as FieldSchema | undefined) : undefined;
  if (!rest.length) refuseCustomAddress(ui, at.d, step!);
  const field = lookup ?? (rest.length ? undefined : fieldOf(at.d, step!));
  if (!field) {
    const relation = !rest.length ? (findRelationship(at.d, step!) as FieldSchema | undefined) : undefined;
    if (relation) return select(ui, at, [step!, 'Id'], optional);
    if (at.d.partial) gap(ui, `the field ${step} of ${at.d.name}, whose fields are only partly known`);
    return refuse(at.d);
  }
  if (!canSee(ui, at.d, field)) return refuse(at.d);
  if (!lookup) {
    at.implied.delete(field.name);
    return void at.fields.set(field.name, field);
  }
  const name = lookup.relationshipName!;
  let parent = at.parents.get(name);
  if (!parent) {
    const d = targetOf(ui, lookup, rest[0]!);
    if (!d) return refuse(at.d);
    parent = { lookup, to: selectionOf(d) };
  }
  const before = parent.to.fields.size + parent.to.parents.size;
  select(ui, parent.to, rest, optional);
  if (parent.to.fields.size + parent.to.parents.size === before && !at.parents.has(name) && !fieldOf(parent.to.d, 'Id')) return;
  at.parents.set(name, parent);
  if (!at.fields.has(lookup.name)) at.implied.add(lookup.name);
  at.fields.set(lookup.name, lookup);
  const id = fieldOf(parent.to.d, 'Id');
  if (id) parent.to.fields.set(id.name, id);
}
