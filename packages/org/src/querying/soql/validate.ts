// Validating: every name a query writes, checked against the schema and what the user may read, before a row is read (cases soql/045, 094, 584, 589, 590).
import { ApexException, NotImplementedError, dateFunctionOf, findChildRelationship, findField, findRelationship, hiddenFromApex, isCustomMetadata, queryUnexpected, relationshipType, type FieldDescribe, type Query, type SObjectDescribe } from '@napex/apex-model';
import type { Asking } from '../querier.ts';
import { filterableType, groupableType, sortableType } from '../../records/index.ts';
import { namedInFrom } from '../views/computed-views.ts';
import { checkDateCall, checkDateConditions, checkDateGrouping, checkSortedOrHeldCall } from './date-function.ts';
import { checkPatterns } from './like.ts';
import { noColumn, noRelation, notSupported, refusal, unsupportedOrder } from './errors.ts';
import { isAggregate } from './group.ts';
import { Refusals } from './inaccessible-fields.ts';
import { checkWhereIds } from './ids.ts';
import { checkDuplicateFields, checkLabelTargets } from './label.ts';
import { checkPicklistFilters } from './multi-picklist.ts';
import { columnFieldAt, describeOf, fieldAt, paths } from './paths.ts';
import { checkPolymorphicPath, checkTypeOfSelect, isPolymorphic } from './polymorphic.ts';
import { unqualified } from './qualified.ts';
import { checkRelationshipNames, noChildRelationship, noRelationship } from './relationships.ts';

export function admit(at: Asking, d: SObjectDescribe, q: Query): void {
  if (!namedInFrom(d)) throw new ApexException('System.QueryException', `entity type ${d.name} does not support query`);
  const found = new Refusals(d);
  if (!at.access.canObject(d, 'read')) {
    if (q.select.length === 1 && q.select[0]!.kind === 'count') {
      found.unrecorded = true;
      if (d.name === 'Profile') throw found.report(at, refusal(at, new ApexException('System.QueryException', "sObject type 'Profile' is not supported.")));
      throw refusal(at, new ApexException('System.SecurityException', `Access to entity '${d.name}' denied`));
    }
    throw unreadable(at, d, q, found);
  }
  validate(at, d, q, found);
  if (found.first) throw found.report(at, found.first);
  if (q.select.length > 1 && q.select.some((s) => s.kind === 'count')) throw new NotImplementedError('COUNT() with other fields', at.loc);
}

function unreadable(at: Asking, d: SObjectDescribe, q: Query, found: Refusals): ApexException {
  try {
    validate(at, d, q, found);
  } catch (e) {
    if (e instanceof ApexException && unknownColumns.has(e)) return e;
    if (!(e instanceof ApexException || e instanceof NotImplementedError)) throw e;
    found.unrecorded = true;
  }
  return found.report(at, refusal(at, notSupported(q.from.toLowerCase() === d.name.toLowerCase() ? q.from : d.name)));
}

function validate(at: Asking, d: SObjectDescribe, q: Query, found: Refusals): void {
  checkRelationshipNames(at, d, q);
  checkDuplicateFields(q, (path) => fieldAt(at, d, path)?.name);
  const check = (from: SObjectDescribe, path: readonly string[], clause?: Clause, missing = noColumn, refused = noColumn, checkCall = checkDateCall) => {
    const date = dateFunctionOf(path);
    if (date) {
      const before = found.first;
      check(from, date.path);
      if (found.first !== before) found.unrecorded = true;
      else checkCall(at, date, fieldAt(at, from, date.path));
      return;
    }
    let on = from;
    for (const [i, name] of path.entries()) {
      if (i === path.length - 1) {
        const field = findField(on, name);
        if (!field || hiddenFromApex(on, field)) throw unknownColumn(missing(name, on.name));
        if (!at.access.canField(on, field, 'read') || hiddenLookup(at, field)) {
          found.refuse(refusal(at, refused(name, on.name)));
          found.name(at, on, field);
        } else if (clause && !found.first) checkFit(at, field, clause);
        return;
      }
      const lookup = findRelationship(on, name);
      if (!lookup) throw noRelationship(name);
      if (!at.access.canField(on, lookup, 'read')) {
        found.refuse(refusal(at, refusedLookup(at, on, lookup, name)));
        found.name(at, on, lookup);
      }
      if (isPolymorphic(lookup)) {
        checkPolymorphicPath(at, on, lookup, path.slice(i), missing);
        if (at.access.canField(on, lookup, 'read') || path[i + 1]?.toLowerCase() !== 'name') found.unrecorded = true;
        return;
      }
      const parent = describeOf(at, relationshipType(lookup));
      if (!at.access.canObject(parent, 'read')) {
        found.refuse(refusal(at, parent.name === 'Profile' ? noRelation(name, on.name) : noRelationship(name)));
        if (parent.name === 'Profile') return;
      }
      on = parent;
    }
  };
  for (const s of q.select) {
    if (s.kind === 'field') check(d, s.path, undefined, isGrouped(q, s.path) ? () => invalidField(s.path) : noColumn);
    if (s.kind === 'aggregate' && s.fn !== 'grouping') checkAggregated(at, d, s.path, found, () => check(d, s.path, undefined, noColumn, () => invalidField(s.path)));
    if (s.kind === 'typeof') {
      checkTypeOfSelect(at, d, s, noColumn);
      found.unrecorded = true;
    }
    if (s.kind === 'children') validateChildren(at, d, s.query, found);
  }
  if (!found.first && !isAggregate(q) && q.select.some((s) => s.kind === 'field' && dateFunctionOf(s.path))) throw queryUnexpected('Date-aggregate functions can only be selected in grouped queries', 'caught');
  for (const p of paths(q.where)) check(d, p, 'filter');
  if (q.where && !found.first) checkDateConditions(at, q.where, 'where');
  if (q.where && !found.first) checkPicklistFilters(q.where, (path) => columnFieldAt(at, d, path), at.loc);
  if (q.where && !found.first) checkWhereIds(at, q.where, (path) => fieldAt(at, d, path));
  if (!found.first && q.orderBy.length && q.select.some((s) => s.kind === 'count')) throw queryUnexpected('COUNT() and ORDER BY may not be used together', 'caught');
  for (const o of q.orderBy) {
    check(d, o.path, o.fn ? undefined : 'sort', noColumn, noColumn, () => {
      if (!isAggregate(q)) throw aggregatedOrder(o.path.join('.'));
    });
    if (o.fn && !found.first && !isAggregate(q)) throw aggregatedOrder(`${o.fn.toUpperCase()}(${columnFieldAt(at, d, o.path)!.name})`);
  }
  if (!found.first && isCustomMetadata(d) && q.orderBy.some((o) => o.path.length > 1)) throw unsupportedOrder();
  for (const g of q.groupBy ?? []) check(d, g, 'group', noColumn, noColumn, checkDateGrouping);
  for (const p of [...paths(q.having), ...q.orderBy.map((o) => o.path).filter(dateFunctionOf)]) check(d, p, undefined, noColumn, noColumn, checkSortedOrHeldCall);
  if (q.having && !found.first) checkDateConditions(at, q.having, 'having');
  if (!found.first) [q.where, q.having].forEach((c) => checkPatterns(c, at.loc));
  if (!found.first) checkLabelTargets(d, q, (path) => fieldAt(at, d, path), at.loc);
}

const aggregatedOrder = (shown: string) => queryUnexpected(`Ordered field cannot be aggregated in a query that is not grouped: ${shown}`, 'caught');

function checkAggregated(at: Asking, d: SObjectDescribe, path: readonly string[], found: Refusals, check: () => void): void {
  if (!fieldAt(at, d, path)) return;
  const before = found.first;
  check();
  if (found.first !== before && path.length > 1) throw new NotImplementedError('an aggregate function over a parent field the user may not read', at.loc);
}

const unknownColumns = new WeakSet<ApexException>();

function unknownColumn(error: ApexException): ApexException {
  unknownColumns.add(error);
  return error;
}

const isGrouped = (q: Query, path: readonly string[]) => !!q.groupBy?.some((g) => g.join('.').toLowerCase() === path.join('.').toLowerCase());

const invalidField = (path: readonly string[]) => new ApexException('System.QueryException', `Invalid field: '${path.join('.')}'`);

type Clause = 'filter' | 'sort' | 'group';

const CLAUSES: Record<Clause, { fits: (f: FieldDescribe) => boolean; refused: ReadonlySet<string>; done: string }> = {
  filter: { fits: filterableType, refused: new Set(['textarea', 'base64']), done: 'filtered' },
  sort: { fits: sortableType, refused: new Set(['textarea', 'address', 'base64', 'multipicklist']), done: 'sorted' },
  group: { fits: groupableType, refused: new Set(['textarea', 'address', 'multipicklist', 'double', 'currency', 'percent', 'datetime']), done: 'grouped' },
};

function checkFit(at: Asking, field: FieldDescribe, clause: Clause): void {
  if (clause === 'filter' && field.type === 'address') throw new ApexException('System.QueryException', 'Address fields can only be filtered using Distance expressions');
  const { fits, refused, done } = CLAUSES[clause];
  if (fits(field)) return;
  if (!refused.has(field.type) && !(clause === 'group' && field.autoNumber)) throw new NotImplementedError(`a field of type ${field.type} that would be ${done}`, at.loc);
  const message = `field '${field.name}' can not be ${done} in a query call`;
  throw clause === 'filter' ? new ApexException('System.QueryException', message) : queryUnexpected(message, 'uncaught');
}

function refusedLookup(at: Asking, on: SObjectDescribe, lookup: FieldDescribe, name: string): ApexException {
  const target = isPolymorphic(lookup) ? undefined : at.sobject(relationshipType(lookup));
  const readable = isPolymorphic(lookup) || (!!target && at.access.canObject(target, 'read'));
  return !lookup.custom && readable ? noRelation(name, on.name) : noRelationship(name);
}

function hiddenLookup(at: Asking, f: FieldDescribe): boolean {
  if (f.type !== 'reference' || !f.custom || isPolymorphic(f)) return false;
  const target = at.sobject(relationshipType(f));
  return !!target && !at.access.canObject(target, 'read');
}

function validateChildren(at: Asking, d: SObjectDescribe, q: Query, found: Refusals): void {
  const name = q.from.slice(q.from.indexOf('.') + 1);
  const rel = findChildRelationship(d, name);
  if (!rel) {
    if (d.partial || d.partialChildren) return;
    throw noChildRelationship(name);
  }
  const child = at.sobject(rel.childSObject);
  if (!child) return;
  if (!at.access.canObject(child, 'read')) {
    found.refuse(refusal(at, noChildRelationship(name)));
    const join = rel.field ? findField(child, rel.field) : undefined;
    if (join) found.name(at, child, join);
  }
  if (q.select.some((s) => s.kind === 'field' && dateFunctionOf(s.path))) throw new ApexException('System.QueryException', 'only root queries support aggregate expressions');
  validate(at, child, unqualified(child, { ...q, from: child.name }), found);
}
