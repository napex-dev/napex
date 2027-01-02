// Checker: SOQL — a query, its subqueries and binds, and SObject describes.

import type * as A from '@napex/apex-parser';
import {
  fieldApexType,
  findChildRelationship,
  findField,
  findRelationship,
  hiddenFromApex,
  relationshipType,
  type SObjectDescribe,
} from '@napex/apex-model';
import { PRIMITIVES, UNKNOWN, named, sobjectType, type StaticType } from '../types/static-type.ts';
import { type Ctx, Checker } from '../checker.ts';
import { noteQueryFields } from '../references/missing-fields.ts';
import { queryProblem, unknownChildRelationship } from './soql-columns.ts';
import { boundsProblem, lockRefusals, queryRuleProblem, unsupportedObject } from './query-rules.ts';
import { isPicklistOperator, type Problem } from './filters.ts';

const SECURITY_ENFORCED_REMOVED = 67;

export type QueryText = Pick<A.SoqlExpr, 'text' | 'lead' | 'loc'>;

export function reportQuery(ck: Checker, e: QueryText, { col, message }: Problem) {
  ck.report(col === undefined ? message : queryProblem(e, col, message), e.loc);
}

function missingParentheses(ck: Checker, v: A.SoqlValue) {
  const text = v.kind === 'literal' && v.literal.type === 'String' ? v.literal : undefined;
  const loc = v.kind === 'bind' ? v.expr.loc : text?.loc;
  if (!loc) return;
  ck.report(`Missing '(' at '${text ? text.value : ':'}'`, loc);
  ck.report("Missing ')' at ']'", loc);
}

export function typeBinds(ck: Checker, q: A.SoqlQuery, ctx: Ctx, subquery: (query: A.SoqlQuery) => void) {
  const values = (v: A.SoqlValue | undefined): void => {
    if (v?.kind === 'bind') ck.expr(v.expr, ctx);
    else if (v?.kind === 'list') v.items.forEach(values);
    else if (v?.kind === 'subquery') subquery(v.query);
  };
  const conds = (c: A.SoqlCondition | undefined): void => {
    if (!c) return;
    if (c.kind === 'compare') {
      if (isPicklistOperator(c.op)) missingParentheses(ck, c.value);
      values(c.value);
    } else if (c.kind === 'not') conds(c.item);
    else c.items.forEach(conds);
  };
  conds(q.where);
  conds(q.having);
  values(q.limit);
  values(q.offset);
}

export function soql(ck: Checker, e: QueryText, q: A.SoqlQuery, ctx: Ctx, child = false, outer?: SObjectDescribe) {
  const d = child ? outer : sobjectDescribe(ck, q.from);
  noteQueryFields(ck, e, q, d);
  typeBinds(ck, q, ctx, (query) => {
    if (query.from.toLowerCase() === q.from.toLowerCase()) reportQuery(ck, e, { col: query.fromCol, message: 'The inner and outer selects should not be on the same object type' });
    else {
      semiJoinField(ck, e, query);
      soql(ck, e, query, ctx, true, sobjectDescribe(ck, query.from));
      if (ck.orgTypes && !sobjectDescribe(ck, query.from) && !ck.orgTypes.mayBeType(query.from)) reportQuery(ck, e, { col: query.fromCol, message: unsupportedObject(query.from) });
    }
  });
  const refused = queryRefusal(ck, q, ctx, child, d);
  if (refused) return reportQuery(ck, e, refused);
  for (const s of q.select) if (s.kind === 'children') childQuery(ck, e, s.query, ctx, d);
  if (!d || d.partial) return;
  const problem = queryRuleProblem(ck, q, d, child);
  for (const refusal of problem ? [problem] : lockRefusals(q, d)) reportQuery(ck, e, refusal);
}

function queryRefusal(ck: Checker, q: A.SoqlQuery, ctx: Ctx, child: boolean, d: SObjectDescribe | undefined): Problem | undefined {
  if (!child && q.securityEnforced && (ck.asUser || (ctx.owner?.apiVersion ?? Infinity) >= SECURITY_ENFORCED_REMOVED)) return { message: 'WITH SECURITY_ENFORCED is no longer supported, use WITH USER_MODE instead.' };
  if (!child && ck.asUser && q.accessMode === 'system') return { message: 'Cannot use SYSTEM_MODE access level in anonymous execution of Apex.' };
  if (q.invalidAggregate) return { message: `Invalid aggregate function: ${q.invalidAggregate}` };
  if (q.allFields) return { message: 'The SOQL FIELDS function is not supported with an unbounded set of fields in this API.' };
  if (!child && /^(openactivity|activityhistory)$/i.test(q.from)) return { message: `entity type ${d?.name ?? q.from} does not support query` };
  if (!child && !d && ck.orgTypes && !ck.orgTypes.mayBeType(q.from)) return { message: `Invalid type: Schema.${q.from}` };
  return boundsProblem(ck, q);
}

function childQuery(ck: Checker, e: QueryText, q: A.SoqlQuery, ctx: Ctx, outer: SObjectDescribe | undefined) {
  const name = q.from.slice(q.from.indexOf('.') + 1);
  const relationship = outer && findChildRelationship(outer, name);
  if (outer && !relationship && !outer.partial && !outer.partialChildren) {
    reportQuery(ck, e, { col: q.fromCol, message: unknownChildRelationship(name) });
    return;
  }
  soql(ck, e, q, ctx, true, relationship ? sobjectDescribe(ck, relationship.childSObject) : undefined);
}

function semiJoinField(ck: Checker, e: QueryText, sub: A.SoqlQuery) {
  const s = sub.select[0];
  if (sub.select.length !== 1 || s?.kind !== 'field' || s.path.length !== 1) return;
  const d = sobjectDescribe(ck, sub.from);
  const f = d && !d.partial ? findField(d, s.path[0]!) : undefined;
  if (f && f.type !== 'id' && f.type !== 'reference') ck.report(`semi join sub selects can only query id fields, cannot use: '${f.name}'`, e.loc);
}

export function field(ck: Checker, d: SObjectDescribe, name: string) {
  const f = findField(d, name);
  return f && ((f.hidden && ck.hidesFields) || hiddenFromApex(d, f)) ? undefined : f;
}

export const isCountQuery = (q: A.SoqlQuery): boolean => q.select.some((s) => s.kind === 'count');

export const isAggregateQuery = (q: A.SoqlQuery): boolean => !!q.groupBy || q.select.some((s) => s.kind === 'aggregate');

export function sobjectDescribe(ck: Checker, name: string): SObjectDescribe | undefined {
  return ck.orgTypes?.sobject(name.replace(/^schema\.(?=[^.]+$)/i, ''));
}

const SCALARS = new Set(['Id', 'Date', 'Datetime', 'Time', 'Blob', 'System.Address']);

function childRecords(ck: Checker, d: SObjectDescribe, name: string): StaticType | undefined {
  const relationship = findChildRelationship(d, name);
  if (!relationship) return undefined;
  const child = sobjectDescribe(ck, relationship.childSObject);
  return child ? { kind: 'named', name: 'List', args: [sobjectType(child)], childRecords: true } : UNKNOWN;
}

export function fieldType(ck: Checker, d: SObjectDescribe, name: string): StaticType | undefined {
  const f = field(ck, d, name);
  if (f) {
    const t = fieldApexType(f);
    return PRIMITIVES[t.toLowerCase()] || SCALARS.has(t) || /^anytype$/i.test(f.type) ? named(t) : UNKNOWN;
  }
  const found = findRelationship(d, name);
  const lookup = found?.hidden && ck.hidesFields ? undefined : found;
  if (!lookup) return childRecords(ck, d, name);
  const parent = sobjectDescribe(ck, relationshipType(lookup));
  return parent ? sobjectType(parent) : UNKNOWN;
}
