// Which fields of a record a request names, resolved over the describes and the user's access: a required field refuses, an optional one is left out.
// That the org treats `fields` and `optionalFields` this way is not recorded from it.

import { findRelationship, type SObjectDescribe } from '@napex/plugin-api';
import type { FieldSchema, SObjectSchema } from '@napex/mirror';
import { canRead, canSee, describeOf, fieldOf, gap, type Ui } from './context.ts';
import { readError } from './errors.ts';

export interface Selection {
  d: SObjectSchema;
  fields: Map<string, FieldSchema>;
  /** By relationship name. */
  parents: Map<string, { lookup: FieldSchema; to: Selection }>;
}

export const selectionOf = (d: SObjectSchema): Selection => ({ d, fields: new Map(), parents: new Map() });

/** The objects a lookup may point at that the schema has and the user may read, those holding `step` first. */
function targetOf(ui: Ui, lookup: FieldSchema, step: string): SObjectSchema | undefined {
  const targets = (lookup.referenceTo ?? []).flatMap((name) => describeOf(ui, name) ?? []).filter((t) => canRead(ui, t));
  return targets.find((t) => fieldOf(t, step) || findRelationship(t, step)) ?? targets[0];
}

/**
 * Adds a path (`Name`, `Account.Owner.Name`) to the selection. A step the object lacks and a step the user may not read
 * are refused alike, as the org hides such a field; the code and message of that are not recorded.
 */
export function select(ui: Ui, at: Selection, path: readonly string[], optional: boolean): void {
  const [step, ...rest] = path;
  const refuse = (of: SObjectDescribe) => {
    if (!optional) throw readError(400, 'INVALID_FIELD', `No such column '${path.join('.')}' on entity '${of.name}', or you do not have access to it`);
  };
  const lookup = rest.length ? (findRelationship(at.d, step!) as FieldSchema | undefined) : undefined;
  const field = lookup ?? (rest.length ? undefined : fieldOf(at.d, step!));
  if (!field) {
    // A relationship asked for without a field of it, which the UI API gives as the nested record.
    const relation = !rest.length ? (findRelationship(at.d, step!) as FieldSchema | undefined) : undefined;
    if (relation) return select(ui, at, [step!, 'Id'], optional);
    if (at.d.partial) gap(ui, `the field ${step} of ${at.d.name}, whose fields are only partly known`);
    return refuse(at.d);
  }
  if (!canSee(ui, at.d, field)) return refuse(at.d);
  if (!lookup) return void at.fields.set(field.name, field);
  const name = lookup.relationshipName!;
  let parent = at.parents.get(name);
  if (!parent) {
    const d = targetOf(ui, lookup, rest[0]!);
    if (!d) return refuse(at.d);
    parent = { lookup, to: selectionOf(d) };
  }
  // Kept only once the whole path is readable: a refused optional field leaves no empty relationship.
  const before = parent.to.fields.size + parent.to.parents.size;
  select(ui, parent.to, rest, optional);
  if (parent.to.fields.size + parent.to.parents.size > before || at.parents.has(name)) at.parents.set(name, parent);
}
