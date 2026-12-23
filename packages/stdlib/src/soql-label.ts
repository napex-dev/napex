// The query engine: toLabel — a picklist's label for a value, and the refusal of a field selected twice (cases soql/110-114, 135, 136).

import { ApexException, NotImplementedError, findField, type FieldDescribe, type Query, type QueryCondition, type SObjectDescribe, type Value } from '@napex/plugin-api';

/** The picklist entry's label for a value; the value itself where the describe lists no entry for it, or no label of its own. */
export function labelOf(f: FieldDescribe | undefined, v: Value): Value {
  if (v?.t !== 'String') return v;
  const entry = f?.picklist?.find((p) => p.value === v.v);
  return entry?.label ? { t: 'String', v: entry.label } : v;
}

/** The field a path ends at on its own object, for a path of one name. */
export function ownField(d: SObjectDescribe, path: readonly string[]): FieldDescribe | undefined {
  return path.length === 1 ? findField(d, path[0]!) : undefined;
}

/**
 * The org refuses a field selected twice, in any case of letters, in the query and in each child subquery; a column under an
 * alias is its own (cases soql/135, 237). The message names the field alone, as the schema spells it, not its relationship path.
 */
export function checkDuplicateFields(q: Query, nameOf: (path: readonly string[]) => string | undefined): void {
  const seen = new Set<string>();
  for (const s of q.select) {
    if (s.kind === 'children') checkDuplicateFields(s.query, () => undefined);
    if (s.kind !== 'field' || s.alias) continue;
    const key = s.path.join('.').toLowerCase();
    if (seen.has(key)) throw new ApexException('System.QueryException', `duplicate field selected: ${nameOf(s.path) ?? s.path.at(-1)}`);
    seen.add(key);
  }
}

/**
 * toLabel only on a picklist, and in the SELECT list on a Record Type's Name (case soql/251). Any other field, through a
 * relationship or on the queried object's own, throws an uncatchable UnexpectedException (cases soql/136, 138-140);
 * picklists are cases soql/110-114.
 */
export function checkLabelTargets(d: SObjectDescribe, q: Query, fieldAt: (path: readonly string[]) => FieldDescribe | undefined, loc: ConstructorParameters<typeof NotImplementedError>[1]): void {
  const check = (path: readonly string[]) => {
    const f = fieldAt(path);
    // A picklist whose values the mirror does not list (a global value set) is still a picklist: its values come back as they are.
    if (f?.picklist || f?.type === 'picklist' || f?.type === 'multipicklist') return;
    if (f) {
      const e = new ApexException('System.UnexpectedException', 'only picklist fields, field history, or platform entity fields (or Record Type Name, Description in the SELECT list) support translation');
      e.uncatchable = true;
      throw e;
    }
    throw new NotImplementedError(`toLabel(${path.join('.')}) on a field ${d.name} lacks`, loc);
  };
  const walk = (c: QueryCondition): void => {
    if (c.kind === 'compare') {
      if (c.toLabel) check(c.path);
    } else if (c.kind === 'not') walk(c.item);
    else c.items.forEach(walk);
  };
  const recordTypeName = (path: readonly string[]) =>
    path.at(-1)!.toLowerCase() === 'name' && (path.length === 1 ? d.name === 'RecordType' : path.at(-2)!.toLowerCase() === 'recordtype');
  for (const s of q.select) if (s.kind === 'field' && s.toLabel && !recordTypeName(s.path)) check(s.path);
  if (q.where) walk(q.where);
}
