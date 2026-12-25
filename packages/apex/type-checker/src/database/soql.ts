// Checker: SOQL — fields, date filters, SObject describes.

import type * as A from '@napex/apex-parser';
import {
  dateFunctionOf,
  fieldApexType,
  findChildRelationship,
  findField,
  findRelationship,
  relationshipType,
  type SObjectDescribe,
} from '@napex/apex-model';
import { PRIMITIVES, UNKNOWN, isNamed, named, sobjectType, type StaticType } from '../types/static-type.ts';
import { type Ctx, Checker } from '../checker.ts';
import { noteQueryFields } from '../references/missing-fields.ts';
import { columnProblem, queryProblem, unknownChildRelationship } from './soql-columns.ts';

const SECURITY_ENFORCED_REMOVED = 67;

export function soql(ck: Checker, e: A.SoqlExpr, q: A.SoqlQuery, ctx: Ctx, child = false, outer?: SObjectDescribe) {
  const values = (v: A.SoqlValue | undefined): void => {
    if (v?.kind === 'bind') ck.expr(v.expr, ctx);
    else if (v?.kind === 'list') v.items.forEach(values);
    else if (v?.kind === 'subquery') {
      semiJoinField(ck, e, v.query);
      soql(ck, e, v.query, ctx, true);
    }
  };
  const d = child ? outer : sobjectDescribe(ck, q.from);
  noteQueryFields(ck, e, q, d);
  const conds = (c: A.SoqlCondition | undefined): void => {
    if (!c) return;
    if (c.kind === 'compare') {
      values(c.value);
      soqlDateFilter(ck, e, q, d, c);
      soqlRecordBind(ck, e, d, c);
    } else if (c.kind === 'not') conds(c.item);
    else c.items.forEach(conds);
  };
  conds(q.where);
  if (!child && q.securityEnforced && (ck.asUser || (ctx.owner?.apiVersion ?? Infinity) >= SECURITY_ENFORCED_REMOVED)) {
    ck.report('WITH SECURITY_ENFORCED is no longer supported, use WITH USER_MODE instead.', e.loc);
  } else if (!child && ck.asUser && q.accessMode === 'system') ck.report('Cannot use SYSTEM_MODE access level in anonymous execution of Apex.', e.loc);
  if (q.invalidAggregate) ck.report(`Invalid aggregate function: ${q.invalidAggregate}`, e.loc);
  values(q.limit);
  values(q.offset);
  if (!child && /^(openactivity|activityhistory)$/i.test(q.from)) ck.report(`entity type ${d?.name ?? q.from} does not support query`, e.loc);
  if (!child && !d && ck.orgTypes && !ck.orgTypes.mayBeType(q.from)) ck.report(`Invalid type: Schema.${q.from}`, e.loc);
  const refused = (col: number, message: string | undefined): boolean => {
    if (message) ck.report(queryProblem(e, col, message), e.loc);
    return !!message;
  };
  for (const s of q.select) {
    if (s.kind === 'children') childQuery(ck, e, s.query, ctx, d);
    if (s.kind !== 'field' || !d || d.partial) continue;
    const date = dateFunctionOf(s.path);
    const target = date?.path.length === 1 ? findField(d, date.path[0]!) : undefined;
    if (date && target && target.type !== 'date' && target.type !== 'datetime') {
      refused(s.col, `field ${target.name} does not support date function ${date.fn.toUpperCase()}`);
      return;
    }
    if (refused(s.col, columnProblem(ck, d, s.path))) return;
  }
  if (!d) return;
  for (const o of q.orderBy) if (!o.fn && refused(o.col, columnProblem(ck, d, o.path))) return;
  refusedCondition(q.where, (c) => !c.fn && refused(c.col, columnProblem(ck, d, c.path)));
}

function refusedCondition(c: A.SoqlCondition | undefined, refused: (c: Extract<A.SoqlCondition, { kind: 'compare' }>) => boolean): boolean {
  if (!c) return false;
  if (c.kind === 'compare') return refused(c);
  if (c.kind === 'not') return refusedCondition(c.item, refused);
  return c.items.some((item) => refusedCondition(item, refused));
}

function childQuery(ck: Checker, e: A.SoqlExpr, q: A.SoqlQuery, ctx: Ctx, outer: SObjectDescribe | undefined) {
  const name = q.from.slice(q.from.indexOf('.') + 1);
  const relationship = outer && findChildRelationship(outer, name);
  if (outer && !relationship && !outer.partial && !outer.partialChildren) {
    ck.report(queryProblem(e, q.fromCol!, unknownChildRelationship(name)), e.loc);
    return;
  }
  soql(ck, e, q, ctx, true, relationship ? sobjectDescribe(ck, relationship.childSObject) : undefined);
}

function semiJoinField(ck: Checker, e: A.SoqlExpr, sub: A.SoqlQuery) {
  const s = sub.select[0];
  if (sub.select.length !== 1 || s?.kind !== 'field' || s.path.length !== 1) return;
  const d = sobjectDescribe(ck, sub.from);
  const f = d && !d.partial ? findField(d, s.path[0]!) : undefined;
  if (f && f.type !== 'id' && f.type !== 'reference') ck.report(`semi join sub selects can only query id fields, cannot use: '${f.name}'`, e.loc);
}

function soqlDateFilter(ck: Checker, e: A.SoqlExpr, q: A.SoqlQuery, d: SObjectDescribe | undefined, c: Extract<A.SoqlCondition, { kind: 'compare' }>) {
  const f = d && !d.partial && c.path.length === 1 ? field(ck, d, c.path[0]!) : undefined;
  if (!f) return;
  if (c.value.kind === 'bind' && f.type === 'date' && isNamed(ck.types.get(c.value.expr) ?? UNKNOWN, 'Datetime')) {
    ck.report('Invalid bind expression type of Datetime for column of type Date', e.loc);
  } else if (c.value.kind === 'date' && f.type === 'datetime' && q.select.every((s) => s.kind === 'count') && /^select /i.test(e.text)) {
    ck.report(queryProblem(e, c.col, `value of filter criterion for field '${f.name}' must be of type dateTime and should not be enclosed in quotes`), e.loc);
  }
}

function soqlRecordBind(ck: Checker, e: A.SoqlExpr, d: SObjectDescribe | undefined, c: Extract<A.SoqlCondition, { kind: 'compare' }>) {
  if (c.value.kind !== 'bind' || c.op === 'in' || c.op === 'not in' || c.fn || !d || d.partial || c.path.length !== 1) return;
  const f = field(ck, d, c.path[0]!);
  const column = f?.type === 'id' || f?.type === 'reference' ? 'Id' : f?.type === 'string' ? 'String' : undefined;
  const t = ck.types.get(c.value.expr);
  if (column && t?.kind === 'named' && t.sobject) ck.report(`Invalid bind expression type of ${t.sobject.name} for column of type ${column}`, e.loc);
}

export function field(ck: Checker, d: SObjectDescribe, name: string) {
  const f = findField(d, name);
  return f?.hidden && ck.hidesFields ? undefined : f;
}

export function soqlListAssignment(ck: Checker, init: A.Expr, to: StaticType, loc: A.Loc) {
  if (init.kind !== 'Soql' || to.kind !== 'named' || !isNamed(to, 'List')) return;
  const want = to.args[0];
  const from = sobjectDescribe(ck, init.query.from);
  if (!from || !want || want.kind !== 'named' || want.name === 'AggregateResult' || !want.sobject || want.sobject.name.toLowerCase() === from.name.toLowerCase()) return;
  ck.report(`Illegal assignment from List<${from.name}> to List<${want.sobject.name}>`, loc);
}

export function sobjectDescribe(ck: Checker, name: string): SObjectDescribe | undefined {
  return ck.orgTypes?.sobject(name.replace(/^schema\.(?=[^.]+$)/i, ''));
}

const SCALARS = new Set(['Id', 'Date', 'Datetime', 'Time', 'Blob', 'System.Address']);

export function fieldType(ck: Checker, d: SObjectDescribe, name: string): StaticType | undefined {
  const f = field(ck, d, name);
  if (f) {
    const t = fieldApexType(f);
    return PRIMITIVES[t.toLowerCase()] || SCALARS.has(t) || /^anytype$/i.test(f.type) ? named(t) : UNKNOWN;
  }
  const found = findRelationship(d, name);
  const lookup = found?.hidden && ck.hidesFields ? undefined : found;
  if (!lookup) return findChildRelationship(d, name) ? UNKNOWN : undefined;
  const parent = sobjectDescribe(ck, relationshipType(lookup));
  return parent ? sobjectType(parent) : UNKNOWN;
}
