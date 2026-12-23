// The query engine (docs/explanation/design/data.md, cases soql/*): runs a parsed query
// against the run's org store and builds the rows as SObject values, as the
// org returns them: the selected fields in SELECT order, Id last if it was
// not selected, parent records and child lists.

import {
  ApexException,
  NotImplementedError,
  dateFunctionOf,
  definePlugin,
  findChildRelationship,
  findField,
  findRelationship,
  integer,
  isCustomMetadata,
  newSObject,
  ref,
  relationshipType,
  setField,
  setParent,
  sobjectOf,
  type AggregateFn,
  type FieldDescribe,
  type NativeContext,
  type Query,
  type QueryCondition,
  type SObjectDescribe,
  type SObjectState,
  type Value,
} from '@napex/plugin-api';
import { inSecurityEnforced, inSystemMode, inUserMode, securityEnforced, systemByVersion, systemMode } from './access-mode.ts';
import { accessView } from './access-view.ts';
import { noColumn, notSupported, refusal, uncatchable, unsupportedOrder } from './soql-errors.ts';
import { setFormatColumn, withFormatColumns } from './soql-format.ts';
import { groupRecords, groupingSets } from './soql-grouping.ts';
import { activityViewRefusal, activityViewRows, isActivityView, refusesQuery } from './activity-views.ts';
import { orgStore, type StoredRecord } from './org-store.ts';
import { storedFieldValue } from './formula.ts';
import { counting } from './limits.ts';
import { aggregate, groupMatches, keyOf } from './soql-group.ts';
import { candidateRows } from './soql-rows.ts';
import { negationOf, orderCompare, test } from './soql-values.ts';
import { checkWhereIds, idMatch, isIdCompare, isIdField } from './soql-compare.ts';
import { unqualified } from './soql-qualified.ts';
import { checkRelationshipNames, joinedLookups, noRelationship } from './soql-relationships.ts';
import { parentOf } from './soql-parent.ts';
import { mdtTarget } from './mdt-relationships.ts';
import { customMetadataRows } from './metadata.ts';
import { checkDateFunctionField, dateFunctionValue } from './soql-date-function.ts';
import { groupRows, noteAggregateRows } from './aggregate-rows.ts';
import { orderKeyOf } from './soql-picklist-order.ts';
import { checkDuplicateFields, checkLabelTargets, labelOf } from './soql-label.ts';
import { checkPolymorphicPath, checkTypeOfSelect, isPolymorphic, nameRecord, polymorphicValue, selectedPaths, setTypeOfParents, typeOfSlot, type TypeOfSlot } from './soql-polymorphic.ts';

/** Runs a query: a List of rows, or the number of rows for COUNT(). */
export function runQuery(ctx: NativeContext, written: Query): Value {
  // WITH SYSTEM_MODE checks none of the running user's permissions (cases tests/Tst_FieldAccess).
  if (written.mode === 'system') return inSystemMode(ctx, () => runQuery(ctx, { ...written, mode: undefined }));
  if (written.userMode) return inUserMode(ctx, () => runQuery(ctx, { ...written, userMode: undefined }));
  if (written.securityEnforced) return inSecurityEnforced(ctx, () => runQuery(ctx, { ...written, securityEnforced: undefined }));
  // A query that names no mode, in a class below API 67, checks no object or field permission (case tests/Tst_ApiVersionAccess).
  if (!systemMode(ctx) && !securityEnforced(ctx) && systemByVersion(ctx)) return inSystemMode(ctx, () => runQuery(ctx, written));
  const d = describeOf(ctx, written.from);
  const q = unqualified(d, written);
  if (refusesQuery(d)) throw activityViewRefusal(d.name);
  // A user who may not read the object: COUNT() is refused for the access, any other query does not know the object.
  if (!accessView(ctx).canObject(d, 'read')) {
    if (q.select.length === 1 && q.select[0]!.kind === 'count') throw refusal(ctx, new ApexException('System.SecurityException', `Access to entity '${d.name}' denied`));
    throw refusal(ctx, notSupported(d.name));
  }
  validate(ctx, d, q);
  const counting = q.select.some((s) => s.kind === 'count');
  if (counting && q.select.length > 1) throw new NotImplementedError('COUNT() with other fields', ctx.loc);
  // A user who is not an administrator reads the records sharing gives them (docs/explanation/design/access.md).
  const candidates = accessView(ctx).readable(d, candidateRows(ctx, d, q));
  if (isAggregate(q)) return runAggregate(ctx, d, candidates, q);
  const rows = select(ctx, d, candidates, q);
  if (counting) return integer(rows.length);
  const list = ctx.construct({ name: 'List', args: [{ name: d.name, args: [] }] }, []);
  const joined = joinedLookups(d, q);
  for (const r of rows) ctx.call(list, 'add', [ref(build(ctx, d, r, q, joined))]);
  return list;
}

function describeOf(ctx: NativeContext, name: string): SObjectDescribe {
  const d = ctx.sobject(name);
  if (!d) throw notSupported(name);
  return d;
}

/** The org checks every column before it runs the query (case soql/045). */
function validate(ctx: NativeContext, d: SObjectDescribe, q: Query): void {
  checkRelationshipNames(ctx, d, q);
  checkDuplicateFields(q, (path) => fieldAt(ctx, d, path)?.name);
  const check = (from: SObjectDescribe, path: readonly string[]) => {
    const date = dateFunctionOf(path);
    if (date) {
      check(from, date.path);
      checkDateFunctionField(ctx, date.fn, fieldAt(ctx, from, date.path));
      return;
    }
    let at = from;
    for (const [i, name] of path.entries()) {
      if (i === path.length - 1) {
        const field = findField(at, name);
        // A field the running user may not read is not a column to it (cases tests/Tst_FieldAccess).
        if (!field) throw noColumn(name, at.name);
        if (!accessView(ctx).canField(at, field, 'read')) throw refusal(ctx, noColumn(name, at.name));
        return;
      }
      const lookup = findRelationship(at, name);
      if (!lookup) throw noRelationship(name);
      if (!accessView(ctx).canField(at, lookup, 'read')) throw refusal(ctx, noColumn(name, at.name));
      if (isPolymorphic(lookup)) return checkPolymorphicPath(ctx, at, lookup, path.slice(i), noColumn);
      const parent = describeOf(ctx, relationshipType(lookup));
      // The parent object of a lookup: the user must read it too (the message for a parent is not recorded).
      if (!accessView(ctx).canObject(parent, 'read')) throw refusal(ctx, noColumn(name, at.name));
      at = parent;
    }
  };
  for (const s of q.select) {
    if (s.kind === 'field') check(d, s.path);
    if (s.kind === 'typeof') checkTypeOfSelect(ctx, d, s, noColumn);
  }
  for (const p of paths(q.where)) check(d, p);
  if (q.where) checkWhereIds(q.where, (path) => fieldAt(ctx, d, path));
  for (const o of q.orderBy) check(d, o.path);
  if (isCustomMetadata(d) && q.orderBy.some((o) => o.path.length > 1)) throw unsupportedOrder();
  for (const g of q.groupBy ?? []) check(d, g);
  for (const p of paths(q.having)) check(d, p);
  checkLabelTargets(d, q, (path) => fieldAt(ctx, d, path), ctx.loc);
}

/** The records that match WHERE, in ORDER BY order, after OFFSET and LIMIT. */
function select(ctx: NativeContext, d: SObjectDescribe, records: StoredRecord[], q: Query): StoredRecord[] {
  let rows = q.where ? records.filter((r) => matches(ctx, d, r, q.where!)) : records;
  if (q.orderBy.length) {
    const keyed = rows.map((r) => ({ r, keys: q.orderBy.map((o) => orderKeyOf(d, o.path, valueAt(ctx, d, r, o.path))) }));
    keyed.sort((a, b) => {
      for (const [i, o] of q.orderBy.entries()) {
        const c = orderCompare(a.keys[i]!, b.keys[i]!, o.desc, o.nullsLast);
        if (c) return c;
      }
      return 0;
    });
    rows = keyed.map((k) => k.r);
  }
  return rows.slice(q.offset ?? 0, q.limit === undefined ? undefined : (q.offset ?? 0) + q.limit);
}

/** A field's stored value, through parent relationships: `Account.Name` on a Contact. */
function valueAt(ctx: NativeContext, d: SObjectDescribe, r: StoredRecord | undefined, path: readonly string[]): Value {
  if (!r) return null;
  const date = dateFunctionOf(path);
  if (date) return dateFunctionValue(ctx, date.fn, valueAt(ctx, d, r, date.path));
  const [head, ...rest] = path;
  if (!rest.length) {
    const f = findField(d, head!);
    if (!f) throw new NotImplementedError(`SOQL on ${d.name}.${head}, which the schema does not list`, ctx.loc);
    return storedFieldValue(ctx, r, f);
  }
  const lookup = findRelationship(d, head!);
  if (!lookup) throw new NotImplementedError(`SOQL through ${d.name}.${head}, which the schema does not list as a relationship`, ctx.loc);
  const { parent, describe } = parentOf(ctx, r, lookup);
  if (isPolymorphic(lookup)) return polymorphicValue(ctx, parent, rest[0]!); // validate allows one field past a polymorphic parent
  return describe ? valueAt(ctx, describe, parent, rest) : null;
}

function matches(ctx: NativeContext, d: SObjectDescribe, r: StoredRecord, c: QueryCondition): boolean {
  if (c.kind === 'not') {
    const negation = negationOf(c.item);
    return negation ? matches(ctx, d, r, negation) : !matches(ctx, d, r, c.item);
  }
  if (c.kind !== 'compare') return c.kind === 'and' ? c.items.every((x) => matches(ctx, d, r, x)) : c.items.some((x) => matches(ctx, d, r, x));
  const raw = valueAt(ctx, d, r, c.path);
  const v = c.toLabel ? labelOf(fieldAt(ctx, d, c.path), raw) : raw;
  if (!c.fn && isIdCompare(c) && isIdField(fieldAt(ctx, d, c.path))) return idMatch(c, v);
  return test(ctx, c, v);
}

// ---------- Rows ----------

/**
 * A row as the org returns it: selected fields in SELECT order, the lookup
 * field of each parent path where the path is, then Id if it was not selected
 * (cases soql/001, 002, 008). Null values are queried but not set (035).
 */
function build(ctx: NativeContext, d: SObjectDescribe, r: StoredRecord, q: Query, first: FieldDescribe[] = []): ApexObjectLike {
  const obj = newSObject(withFormatColumns(d, q.select));
  const s = sobjectOf(obj)!;
  s.queried = new Set();
  for (const f of first) put(ctx, s, r, f);
  const parents = new Map<string, { query: Query; lookup: FieldDescribe }>();
  const typeofs: TypeOfSlot[] = [];
  for (const sel of q.select) {
    if (setFormatColumn(ctx, s, d, r, sel)) continue;
    if (sel.kind === 'count') continue;
    if (sel.kind === 'children') {
      children(ctx, d, r, s, sel.query);
      continue;
    }
    if (sel.kind === 'typeof') {
      const slot = typeOfSlot(ctx, d, sel);
      put(ctx, s, r, slot.lookup);
      typeofs.push(slot);
      continue;
    }
    const [head, ...rest] = sel.path;
    if (!rest.length) {
      const f = findField(d, head!);
      if (!f) throw new NotImplementedError(`SOQL on ${d.name}.${head}, which the schema does not list`, ctx.loc);
      put(ctx, s, r, f);
      const held = sel.kind === 'field' && sel.toLabel ? s.fields.get(f.name.toLowerCase()) : undefined;
      if (held) held.value = labelOf(f, held.value);
      continue;
    }
    const lookup = findRelationship(d, head!);
    if (!lookup) throw new NotImplementedError(`SOQL through ${d.name}.${head}, which the schema does not list as a relationship`, ctx.loc);
    put(ctx, s, r, lookup);
    const key = lookup.relationshipName!.toLowerCase();
    const p = parents.get(key) ?? { query: { from: relationshipType(lookup), select: [], orderBy: [] }, lookup };
    // An aliased toLabel through a parent is a column of the parent record (case soql/251).
    p.query.select.push({ kind: 'field', path: rest, ...(sel.kind === 'field' && sel.toLabel ? { toLabel: true as const, ...(sel.alias ? { alias: sel.alias } : {}) } : {}) });
    parents.set(key, p);
  }
  // A path through a parent in WHERE adds the lookup field too (case soql/026).
  for (const path of paths(q.where)) {
    const lookup = path.length > 1 ? findRelationship(d, path[0]!) : undefined;
    if (lookup) put(ctx, s, r, lookup);
  }
  const id = findField(d, 'Id');
  if (id) put(ctx, s, r, id);
  // Parent records print their Id first (case soql/008).
  for (const [key, { query, lookup }] of parents) {
    s.queried.add(key);
    const { parent, describe } = parentOf(ctx, r, lookup);
    if (isPolymorphic(lookup)) {
      setParent(s, lookup, parent ? ref(nameRecord(ctx, parent, selectedPaths(query))) : null);
      continue;
    }
    const parentId = describe && findField(describe, 'Id');
    setParent(s, lookup, parent && describe ? ref(build(ctx, describe, parent, { ...query, from: describe.name }, parentId ? [parentId] : [])) : null);
  }
  setTypeOfParents(ctx, s, typeofs, (lookup) => parentOf(ctx, r, lookup).parent, (pd, pr, q2) => build(ctx, pd, pr, q2, [findField(pd, 'Id')!]));
  return obj;
}

type ApexObjectLike = ReturnType<typeof newSObject>;

function paths(c: QueryCondition | undefined): string[][] {
  if (!c) return [];
  if (c.kind === 'compare') return [c.path];
  if (c.kind === 'not') return paths(c.item);
  return c.items.flatMap(paths);
}

/** Sets a field the query selected; null values stay unset but count as queried. */
function put(ctx: NativeContext, s: SObjectState, r: StoredRecord, f: FieldDescribe): void {
  const key = f.name.toLowerCase();
  s.queried!.add(key);
  if (s.fields.has(key)) return;
  const v = storedFieldValue(ctx, r, f);
  if (v !== null) setField(s, f, v);
}

/** A child subquery: the children's lookup field and Id come first (case soql/009). */
function children(ctx: NativeContext, d: SObjectDescribe, r: StoredRecord, s: SObjectState, q: Query): void {
  // `FROM Account.Contacts` names the relationship with its parent in front; another object in front is no relationship path (case soql/192).
  const [parent, name] = q.from.includes('.') ? [q.from.slice(0, q.from.indexOf('.')), q.from.slice(q.from.indexOf('.') + 1)] : [d.name, q.from];
  if (parent.toLowerCase() !== d.name.toLowerCase()) throw new ApexException('System.QueryException', `Didn't understand relationship '${parent}' in field path. If you are attempting to use a custom relationship, be sure to append the '__r' after the custom relationship name. Please reference your WSDL or the describe call for the appropriate names.`);
  const rel = findChildRelationship(d, name);
  if (!rel?.field) throw new NotImplementedError(`the child relationship ${d.name}.${name}, which the schema does not list`, ctx.loc);
  const cd = describeOf(ctx, rel.childSObject);
  // A child the user may not read is not a relationship to it (the org's message for a name it does not know; for this case it is not recorded).
  if (!accessView(ctx).canObject(cd, 'read')) {
    throw refusal(ctx, new ApexException('System.QueryException', `Didn't understand relationship '${q.from}' in FROM part of query call. If you are attempting to use a custom relationship, be sure to append the '__r' after the custom relationship name. Please reference your WSDL or the describe call for the appropriate names.`));
  }
  for (const sel of q.select) {
    if (sel.kind !== 'field' || sel.path.length !== 1) continue;
    const field = findField(cd, sel.path[0]!);
    if (field && !accessView(ctx).canField(cd, field, 'read')) throw refusal(ctx, noColumn(sel.path[0]!, cd.name));
  }
  const fk = findField(cd, rel.field);
  const id = findField(cd, 'Id');
  if (!fk || !id) throw new NotImplementedError(`the child relationship ${d.name}.${q.from}: ${cd.name} has no field ${rel.field}`, ctx.loc);
  const key = (rel.relationshipName ?? name).toLowerCase();
  if (s.children.has(key)) throw new NotImplementedError(`the child relationship ${name} twice in one query`, ctx.loc);
  const parentId = r.id;
  const own = isActivityView(cd.name) ? activityViewRows(ctx, cd, rel.field, parentId, q) : accessView(ctx).readable(cd, (mdtTarget(fk) ? customMetadataRows(ctx, cd) : orgStore(ctx).records.rowsOf(cd)).filter(
    (c) => c.fields.get(fk.name.toLowerCase())?.value?.v === parentId,
  ));
  const list = ctx.construct({ name: 'List', args: [{ name: cd.name, args: [] }] }, []);
  for (const c of select(ctx, cd, own, { ...q, from: cd.name })) ctx.call(list, 'add', [ref(build(ctx, cd, c, q, [fk, id]))]);
  s.children.set(key, { name: rel.relationshipName ?? name, value: list });
  s.queried!.add(key);
}

// ---------- Aggregates (cases soql/049-061) ----------

/** A query with GROUP BY or an aggregate function in SELECT returns AggregateResult rows, one per group. */
function isAggregate(q: Query): boolean {
  return !!q.groupBy || q.select.some((s) => s.kind === 'aggregate');
}

const samePath = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every((x, i) => x.toLowerCase() === b[i]!.toLowerCase());

/** The field a path names, through parent relationships: `Account.Name` on a Contact. Validate has checked it exists. */
function fieldAt(ctx: NativeContext, d: SObjectDescribe, path: readonly string[]): FieldDescribe | undefined {
  const [head, ...rest] = path;
  if (!rest.length) return findField(d, head!);
  const lookup = findRelationship(d, head!);
  return lookup && !isPolymorphic(lookup) ? fieldAt(ctx, describeOf(ctx, relationshipType(lookup)), rest) : undefined;
}

const NUMERIC = new Set(['int', 'long', 'double', 'currency', 'percent']);
// A picklist's MIN and MAX follow the picklist's own order, not the alphabet (case soql/050): not in the mirror, so a gap.
const ORDERED = new Set(['string', 'int', 'long', 'double', 'currency', 'percent', 'date', 'datetime', 'id', 'reference']);

/** One result column: a grouped field, or an aggregate under its alias or `exprN`. */
interface Column {
  name: string;
  path: string[];
  fn?: AggregateFn;
}

interface Group {
  rows: StoredRecord[];
  /** Per GROUP BY field, whether this group keeps it (ROLLUP and CUBE); the others read null. Absent when every field is kept. */
  kept?: boolean[];
}

function runAggregate(ctx: NativeContext, d: SObjectDescribe, candidates: StoredRecord[], q: Query): Value {
  const groupBy = q.groupBy ?? [];
  if (q.select.some((s) => s.kind === 'count')) {
    if (q.groupBy) throw uncatchable('COUNT() cannot be used with GROUP BY - use COUNT(Id) instead');
    throw new NotImplementedError('COUNT() with other fields', ctx.loc);
  }
  // A roll-up summary field cannot be grouped, and the org refuses the query as a whole (case soql/125).
  for (const g of groupBy) {
    const rollup = fieldAt(ctx, d, g);
    // RecordCount of a duplicate record set is one the platform keeps, and is grouped (case dml/502).
    if (rollup?.rollup && !rollup.rollup.groupable) throw uncatchable(`field '${rollup.name}' can not be grouped in a query call`);
  }
  const grouped = (path: readonly string[]) => groupBy.some((g) => samePath(g, path));
  const written = (path: readonly string[], what: string) => {
    if (path.length > 1) throw new NotImplementedError(`${what} for ${path.join('.')}, a field of a parent record`, ctx.loc);
    return path[0]!;
  };

  // The columns, in SELECT order. Unaliased aggregates count up from expr0 (case soql/052).
  const columns: Column[] = [];
  const aliases = new Map<string, string>();
  let expr = 0;
  for (const s of q.select) {
    if (s.kind === 'children') throw new NotImplementedError('a child subquery in an aggregate query', ctx.loc);
    if (s.kind === 'typeof') throw new NotImplementedError('TYPEOF in an aggregate query', ctx.loc);
    if (s.kind === 'count') continue;
    if (s.alias) {
      const seen = aliases.get(s.alias.toLowerCase());
      if (seen === s.alias) throw new ApexException('System.QueryException', `duplicate alias: ${s.alias}`);
      if (seen) throw new NotImplementedError(`aliases ${seen} and ${s.alias}, which differ only in case`, ctx.loc);
      aliases.set(s.alias.toLowerCase(), s.alias);
    }
    if (s.kind === 'field') {
      if (!grouped(s.path)) throw uncatchable(`Field must be grouped or aggregated: ${written(s.path, 'the error "Field must be grouped or aggregated"')}`);
      // A date function is an unnamed expression like an aggregate: expr0, expr1 (case soql/130).
      columns.push({ name: s.alias ?? (dateFunctionOf(s.path) ? `expr${expr++}` : fieldAt(ctx, d, s.path)!.name), path: s.path });
      continue;
    }
    if (s.fn === 'grouping') {
      if (!grouped(s.path)) throw new NotImplementedError('GROUPING() of a field that is not grouped', ctx.loc);
      columns.push({ name: s.alias ?? `expr${expr++}`, path: s.path, fn: 'grouping' });
      continue;
    }
    checkAggregate(ctx, d, s.fn, s.path);
    if (grouped(s.path)) {
      if (s.fn !== 'count') throw new NotImplementedError(`${s.fn.toUpperCase()} of a field that is grouped`, ctx.loc);
      throw new ApexException('System.QueryException', `Grouped field should not be aggregated: ${written(s.path, 'the error "Grouped field should not be aggregated"')}`);
    }
    columns.push({ name: s.alias ?? `expr${expr++}`, path: s.path, fn: s.fn });
  }

  // What the org refuses before it reads a row: ORDER BY and HAVING on a field that is not grouped.
  for (const o of q.orderBy) {
    if (!o.fn && !grouped(o.path)) throw uncatchable(`Ordered field must be grouped or aggregated: ${written(o.path, 'the error "Ordered field must be grouped or aggregated"')}`);
    if (o.fn) checkAggregate(ctx, d, o.fn, o.path);
  }
  const having = (c: QueryCondition): void => {
    if (c.kind === 'not') return having(c.item);
    if (c.kind !== 'compare') return c.items.forEach(having);
    if (!c.fn) {
      if (!grouped(c.path)) throw uncatchable('HAVING expression must be grouped or aggregated');
      return;
    }
    checkAggregate(ctx, d, c.fn, c.path);
    const values = Array.isArray(c.value) ? c.value : [c.value];
    if (values.some((v) => v?.t === 'String')) {
      if (c.fn !== 'sum' && c.fn !== 'avg') throw new NotImplementedError(`HAVING ${c.fn.toUpperCase()}(...) compared with text`, ctx.loc);
      throw new ApexException('System.QueryException', `value of filter criterion for expression ${c.fn.toUpperCase()}(${c.path.join('.')}) must be of type double and should not be enclosed in quotes`);
    }
  };
  if (q.having) having(q.having);

  // Groups, in the order their first record comes: without ORDER BY the org's order is not recorded.
  const records = q.where ? candidates.filter((r) => matches(ctx, d, r, q.where!)) : candidates;
  const groups: Group[] = [];
  if (!q.groupBy) groups.push({ rows: records });
  else {
    const keyFor = (r: StoredRecord, kept?: boolean[]) => JSON.stringify(groupBy.map((g, i) => (kept && !kept[i] ? null : keyOf(valueAt(ctx, d, r, g)))));
    groups.push(...groupRecords(records, q.grouping ? groupingSets(groupBy.length, q.grouping) : [undefined], keyFor, () => new NotImplementedError('GROUP BY values that differ only in case', ctx.loc)));
  }

  // Without ORDER BY the org lists the group whose first grouped value is null first (case collections/113); the rest keep their order.
  if (q.groupBy && !q.orderBy.length) {
    const isNull = (g: Group) => (g.rows.length ? valueAt(ctx, d, g.rows[0], groupBy[0]!) === null : false);
    groups.splice(0, groups.length, ...groups.filter(isNull), ...groups.filter((g) => !isNull(g)));
  }

  const valueOf = (g: Group, path: readonly string[], fn: AggregateFn | undefined): Value => {
    const at = groupBy.findIndex((p) => samePath(p, path));
    // GROUPING(field) is 1 in a group that has rolled the field up, else 0; a rolled-up field reads null.
    if (fn === 'grouping') return integer(g.kept && !g.kept[at] ? 1 : 0);
    if (fn) return aggregate(g.rows.map((r) => valueAt(ctx, d, r, path)), fn);
    if (g.kept && at >= 0 && !g.kept[at]) return null;
    return g.rows.length ? valueAt(ctx, d, g.rows[0], path) : null;
  };
  const kept = q.having ? groups.filter((g) => groupMatches(ctx, q.having!, (c) => valueOf(g, c.path, c.fn))) : groups;
  if (q.orderBy.length) {
    const keyed = kept.map((g) => ({ g, keys: q.orderBy.map((o) => (o.fn ? valueOf(g, o.path, o.fn) : orderKeyOf(d, o.path, valueOf(g, o.path, o.fn)))) }));
    keyed.sort((a, b) => {
      for (const [i, o] of q.orderBy.entries()) {
        const c = orderCompare(a.keys[i]!, b.keys[i]!, o.desc, o.nullsLast);
        if (c) return c;
      }
      return 0;
    });
    kept.splice(0, kept.length, ...keyed.map((k) => k.g));
  }
  const page = kept.slice(q.offset ?? 0, q.limit === undefined ? undefined : (q.offset ?? 0) + q.limit);

  // The rows are AggregateResults whose fields are the columns (cases soql/049-054).
  const describe: SObjectDescribe = { name: 'AggregateResult', fields: columns.map((c) => ({ name: c.name, type: 'anyType' })) };
  const list = ctx.construct({ name: 'List', args: [{ name: 'AggregateResult', args: [] }] }, []);
  const functions = columns.flatMap((c) => (c.fn && c.fn !== 'grouping' ? [c.fn] : []));
  let counted = 0;
  for (const g of page) {
    const row = newSObject(describe);
    const state = sobjectOf(row)!;
    for (const [i, c] of columns.entries()) setField(state, describe.fields[i]!, valueOf(g, c.path, c.fn));
    ctx.call(list, 'add', [ref(row)]);
    counted += groupRows(functions, g.rows.length);
  }
  noteAggregateRows(list, counted);
  return list;
}

/** The org's checks of an aggregate function and the field it takes (cases soql/055). */
function checkAggregate(ctx: NativeContext, d: SObjectDescribe, fn: AggregateFn, path: readonly string[]): void {
  if (fn === 'grouping') return;
  const f = fieldAt(ctx, d, path);
  if (!f) {
    if (path.length > 1 && !findRelationship(d, path[0]!)) throw noRelationship(path[0]!);
    if (path.length > 1) throw new NotImplementedError(`${fn.toUpperCase()} of ${path.join('.')}, which the schema does not list`, ctx.loc);
    throw new ApexException('System.QueryException', `Invalid field: '${path[0]}'`);
  }
  if (fn === 'count' || fn === 'count_distinct') return;
  const numeric = fn === 'sum' || fn === 'avg';
  if (numeric ? NUMERIC.has(f.type) : ORDERED.has(f.type)) return;
  if (f.type === 'picklist' && !numeric) throw new NotImplementedError(`${fn.toUpperCase()} of ${f.name}, a picklist: the org orders its values as the picklist does`, ctx.loc);
  if (numeric && (f.type === 'string' || f.type === 'picklist')) throw new ApexException('System.QueryException', `field ${f.name} does not support aggregate operator ${fn.toUpperCase()}`);
  throw new NotImplementedError(`${fn.toUpperCase()} of ${f.name}, a ${f.type} field`, ctx.loc);
}

export const soqlPlugin = definePlugin({
  name: 'stdlib/soql',
  register(r) {
    r.defineQueryEngine(counting(runQuery));
  },
});
