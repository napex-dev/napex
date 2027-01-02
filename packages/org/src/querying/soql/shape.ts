// Shaping: the rows of a query as the SObjects the org returns, in its sort order and page, with their parents and child lists (cases soql/001, 002, 008, 009, 035).

import { NotImplementedError, findChildRelationship, findField, findRelationship, isEntityDefinition, newSObject, ref, relationshipType, setField, setParent, sobjectOf, type ApexObject, type FieldDescribe, type Query, type SObjectDescribe, type SObjectState } from '@napex/apex-model';
import { type StoredRecord } from '../../records/index.ts';
import { storedFieldValue } from '../../formulas/index.ts';
import type { Answer, Asking } from '../querier.ts';
import { page, sortedBy } from '../ordering/order.ts';
import { childRows, parentRow } from '../views/computed-views.ts';
import { filtered } from './filter.ts';
import { setFormatColumn, withFormatColumns } from './format.ts';
import { labelOf } from './label.ts';
import { describeOf, orderKeyAt, paths, valueAt } from './paths.ts';
import { isPolymorphic, shownAsName, selectedPaths, setTypeOfParents, typeOfSlot, type TypeOfSlot } from './polymorphic.ts';
import { joinedLookups, noRelationship } from './relationships.ts';

export function arranged(at: Asking, d: SObjectDescribe, rows: StoredRecord[], q: Query): StoredRecord[] {
  const sorted = q.orderBy.length ? sortedBy(rows, q.orderBy, (r, o) => orderKeyAt(at, d, o.path, valueAt(at, d, r, o.path, q.allRows))) : rows;
  return page(sorted, q);
}

export function shaped(at: Asking, d: SObjectDescribe, records: readonly StoredRecord[], q: Query): Answer {
  const joined = joinedLookups(d, q);
  const rows = records.map((r) => build(at, d, r, q, joined));
  return { type: d.name, rows, queryRows: rows.reduce((n, row) => n + 1 + childCount(at, row), 0) };
}

function childCount(at: Asking, row: ApexObject): number {
  let n = 0;
  for (const child of sobjectOf(row)!.children.values()) if (child.value?.t === 'Ref') n += at.run.host.sizeOf(child.value);
  return n;
}

function build(at: Asking, d: SObjectDescribe, r: StoredRecord, q: Query, first: FieldDescribe[] = []): ApexObject {
  const obj = newSObject(withFormatColumns(d, q.select));
  const s = sobjectOf(obj)!;
  s.queried = new Set();
  for (const f of first) put(at, s, r, f);
  const parents = new Map<string, { query: Query; lookup: FieldDescribe }>();
  const typeofs: TypeOfSlot[] = [];
  for (const sel of q.select) {
    if (setFormatColumn(at, s, d, r, sel)) continue;
    if (sel.kind === 'count') continue;
    if (sel.kind === 'children') {
      children(at, d, r, s, { ...sel.query, allRows: q.allRows });
      continue;
    }
    if (sel.kind === 'typeof') {
      const slot = typeOfSlot(at, d, sel);
      put(at, s, r, slot.lookup);
      typeofs.push(slot);
      continue;
    }
    const [head, ...rest] = sel.path;
    if (!rest.length) {
      const f = findField(d, head!);
      if (!f) throw new NotImplementedError(`SOQL on ${d.name}.${head}, which the schema does not list`, at.loc, 'project-data');
      put(at, s, r, f);
      const held = sel.kind === 'field' && sel.toLabel ? s.fields.get(f.name.toLowerCase()) : undefined;
      if (held) held.value = labelOf(f, held.value);
      continue;
    }
    const lookup = findRelationship(d, head!);
    if (!lookup) throw new NotImplementedError(`SOQL through ${d.name}.${head}, which the schema does not list as a relationship`, at.loc, 'project-data');
    put(at, s, r, lookup);
    const key = lookup.relationshipName!.toLowerCase();
    const p = parents.get(key) ?? { query: { from: relationshipType(lookup), select: [], orderBy: [] }, lookup };
    p.query.select.push({ kind: 'field', path: rest, ...(sel.kind === 'field' && sel.toLabel ? { toLabel: true as const, ...(sel.alias ? { alias: sel.alias } : {}) } : {}) });
    parents.set(key, p);
  }
  for (const path of paths(q.where)) {
    const lookup = path.length > 1 ? findRelationship(d, path[0]!) : undefined;
    if (lookup) put(at, s, r, lookup);
  }
  const id = findField(d, 'Id');
  if (id) put(at, s, r, id);
  const durableId = isEntityDefinition(d) ? findField(d, 'DurableId') : undefined;
  if (durableId && !s.fields.has('durableid')) setField(s, durableId, storedFieldValue(at.formulas, r, durableId));
  for (const [key, { query, lookup }] of parents) {
    s.queried.add(key);
    const parent = parentRow(at, r, lookup, q.allRows);
    if (isPolymorphic(lookup)) {
      const named = shownAsName(at, lookup, parent, selectedPaths(query));
      if (named !== 'hidden') setParent(s, lookup, named ? ref(named) : null);
      continue;
    }
    const parentId = parent && findField(parent.describe, 'Id');
    setParent(s, lookup, parent ? ref(build(at, parent.describe, parent, { ...query, from: parent.describe.name, allRows: q.allRows }, parentId ? [parentId] : [])) : null);
  }
  setTypeOfParents(at, s, typeofs, (lookup) => parentRow(at, r, lookup, q.allRows), (pd, pr, q2) => build(at, pd, pr, q2, [findField(pd, 'Id')!]));
  return obj;
}

function put(at: Asking, s: SObjectState, r: StoredRecord, f: FieldDescribe): void {
  const key = f.name.toLowerCase();
  s.queried!.add(key);
  if (s.fields.has(key)) return;
  const v = storedFieldValue(at.formulas, r, f);
  if (v !== null) setField(s, f, v);
}

export function childQuery(at: Asking, d: SObjectDescribe, q: Query) {
  const [parent, name] = q.from.includes('.') ? [q.from.slice(0, q.from.indexOf('.')), q.from.slice(q.from.indexOf('.') + 1)] : [d.name, q.from];
  if (parent.toLowerCase() !== d.name.toLowerCase()) throw noRelationship(parent);
  const rel = findChildRelationship(d, name);
  if (!rel?.field) throw new NotImplementedError(`the child relationship ${d.name}.${name}, which the schema does not list`, at.loc, 'project-data');
  const cd = describeOf(at, rel.childSObject);
  const fk = findField(cd, rel.field);
  const id = findField(cd, 'Id');
  if (!fk || !id) throw new NotImplementedError(`the child relationship ${d.name}.${q.from}: ${cd.name} has no field ${rel.field}`, at.loc);
  return { name: rel.relationshipName ?? name, cd, fk, shape: (rows: readonly StoredRecord[]) => rows.map((c) => build(at, cd, c, q, [fk, id])) };
}

function children(at: Asking, d: SObjectDescribe, r: StoredRecord, s: SObjectState, q: Query): void {
  const { name, cd, fk, shape } = childQuery(at, d, q);
  const key = name.toLowerCase();
  if (s.children.has(key)) throw new NotImplementedError(`the child relationship ${name} twice in one query`, at.loc);
  const own = childRows(at, cd, fk, r.id, q);
  const matched = q.where ? filtered(at, cd, own, q.where, q.allRows) : own;
  const list = at.run.host.listOf(cd.name, shape(arranged(at, cd, matched, q)));
  s.children.set(key, { name, value: list });
  s.queried!.add(key);
}
