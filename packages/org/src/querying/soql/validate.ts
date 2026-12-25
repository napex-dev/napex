// Validating: every name a query writes, checked against the schema and what the user may read, before a row is read (cases soql/045, 094).
import { ApexException, NotImplementedError, dateFunctionOf, findChildRelationship, findField, findRelationship, isCustomMetadata, relationshipType, type FieldDescribe, type Query, type SObjectDescribe } from '@napex/apex-model';
import type { Asking } from '../querier.ts';
import { filterableType, groupableType, sortableType } from '../../records/index.ts';
import { namedInFrom } from '../views/computed-views.ts';
import { checkDateFunctionField } from './date-function.ts';
import { noColumn, noRelation, notSupported, refusal, uncatchable, unsupportedOrder } from './errors.ts';
import { checkWhereIds } from './ids.ts';
import { checkDuplicateFields, checkLabelTargets } from './label.ts';
import { describeOf, fieldAt, paths } from './paths.ts';
import { checkPolymorphicPath, checkTypeOfSelect, isPolymorphic } from './polymorphic.ts';
import { unqualified } from './qualified.ts';
import { checkRelationshipNames, noChildRelationship, noRelationship } from './relationships.ts';

export function admit(at: Asking, d: SObjectDescribe, q: Query): void {
  if (!namedInFrom(d)) throw new ApexException('System.QueryException', `entity type ${d.name} does not support query`);
  if (!at.access.canObject(d, 'read')) {
    if (q.select.length === 1 && q.select[0]!.kind === 'count') {
      if (d.name === 'Profile') throw refusal(at, new ApexException('System.QueryException', "sObject type 'Profile' is not supported."));
      throw refusal(at, new ApexException('System.SecurityException', `Access to entity '${d.name}' denied`));
    }
    throw refusal(at, notSupported(d.name));
  }
  validate(at, d, q);
  if (q.select.length > 1 && q.select.some((s) => s.kind === 'count')) throw new NotImplementedError('COUNT() with other fields', at.loc);
}

function validate(at: Asking, d: SObjectDescribe, q: Query): void {
  checkRelationshipNames(at, d, q);
  checkDuplicateFields(q, (path) => fieldAt(at, d, path)?.name);
  const check = (from: SObjectDescribe, path: readonly string[], clause?: Clause) => {
    const date = dateFunctionOf(path);
    if (date) {
      check(from, date.path);
      checkDateFunctionField(at, date.fn, fieldAt(at, from, date.path));
      return;
    }
    let on = from;
    for (const [i, name] of path.entries()) {
      if (i === path.length - 1) {
        const field = findField(on, name);
        if (!field) throw noColumn(name, on.name);
        if (!at.access.canField(on, field, 'read') || hiddenLookup(at, field)) throw refusal(at, noColumn(name, on.name));
        if (clause) checkFit(at, field, clause);
        return;
      }
      const lookup = findRelationship(on, name);
      if (!lookup) throw noRelationship(name);
      if (!at.access.canField(on, lookup, 'read')) throw refusal(at, noRelationship(name));
      if (isPolymorphic(lookup)) return checkPolymorphicPath(at, on, lookup, path.slice(i), noColumn);
      const parent = describeOf(at, relationshipType(lookup));
      if (!at.access.canObject(parent, 'read')) throw refusal(at, parent.name === 'Profile' ? noRelation(name, on.name) : noRelationship(name));
      on = parent;
    }
  };
  for (const s of q.select) {
    if (s.kind === 'field') check(d, s.path);
    if (s.kind === 'typeof') checkTypeOfSelect(at, d, s, noColumn);
    if (s.kind === 'children') validateChildren(at, d, s.query);
  }
  for (const p of paths(q.where)) check(d, p, 'filter');
  if (q.where) checkWhereIds(q.where, (path) => fieldAt(at, d, path));
  for (const o of q.orderBy) check(d, o.path, o.fn ? undefined : 'sort');
  if (isCustomMetadata(d) && q.orderBy.some((o) => o.path.length > 1)) throw unsupportedOrder();
  for (const g of q.groupBy ?? []) check(d, g, 'group');
  for (const p of paths(q.having)) check(d, p);
  checkLabelTargets(d, q, (path) => fieldAt(at, d, path), at.loc);
}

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
  if (!refused.has(field.type)) throw new NotImplementedError(`a field of type ${field.type} that would be ${done}`, at.loc);
  const message = `field '${field.name}' can not be ${done} in a query call`;
  throw clause === 'filter' ? new ApexException('System.QueryException', message) : uncatchable(message);
}

function hiddenLookup(at: Asking, f: FieldDescribe): boolean {
  if (f.type !== 'reference' || !f.custom || isPolymorphic(f)) return false;
  const target = at.sobject(relationshipType(f));
  return !!target && !at.access.canObject(target, 'read');
}

function validateChildren(at: Asking, d: SObjectDescribe, q: Query): void {
  const name = q.from.slice(q.from.indexOf('.') + 1);
  const rel = findChildRelationship(d, name);
  if (!rel) {
    if (d.partial || d.partialChildren) return;
    throw noChildRelationship(name);
  }
  const child = at.sobject(rel.childSObject);
  if (!child) return;
  if (!at.access.canObject(child, 'read')) throw refusal(at, noChildRelationship(name));
  validate(at, child, unqualified(child, { ...q, from: child.name }));
}
