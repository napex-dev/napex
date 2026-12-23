// Checker: SOQL — fields, date filters, SObject describes.

import type * as A from '@napex/parser';
import {
  dateFunctionOf,
  fieldApexType,
  findChildRelationship,
  findField,
  findRelationship,
  relationshipType,
  type SObjectDescribe,
} from '@napex/plugin-api';
import { PRIMITIVES, UNKNOWN, isNamed, named, sobjectType, type StaticType } from '../static-type.ts';
import { type Ctx, Checker } from '../checker.ts';
import { noteQueryFields } from './missing-fields.ts';

/** soql/029, 030: an object or field the org does not have. Binds are checked as expressions. */
export function soql(ck: Checker, e: A.SoqlExpr, q: A.SoqlQuery, ctx: Ctx, child = false) {
  const values = (v: A.SoqlValue | undefined): void => {
    if (v?.kind === 'bind') ck.expr(v.expr, ctx);
    else if (v?.kind === 'list') v.items.forEach(values);
    else if (v?.kind === 'subquery') {
      semiJoinField(ck, e, v.query);
      soql(ck, e, v.query, ctx, true);
    }
  };
  // A subquery's FROM is a relationship name, not checked yet.
  const d = child ? undefined : sobjectDescribe(ck, q.from);
  noteQueryFields(ck, e, q, d);
  const conds =(c: A.SoqlCondition | undefined): void => {
    if (!c) return;
    if (c.kind === 'compare') {
      values(c.value);
      soqlDateFilter(ck, e, q, d, c);
      soqlRecordBind(ck, e, d, c);
    } else if (c.kind === 'not') conds(c.item);
    else c.items.forEach(conds);
  };
  conds(q.where);
  // Anonymous Apex is refused these at compile time (soql/065, 066); in a class the org's message is not recorded.
  if (ck.asUser && !child) {
    if (q.securityEnforced) ck.report('WITH SECURITY_ENFORCED is no longer supported, use WITH USER_MODE instead.', e.loc);
    else if (q.accessMode === 'system') ck.report('Cannot use SYSTEM_MODE access level in anonymous execution of Apex.', e.loc);
  }
  if (q.invalidAggregate) ck.report(`Invalid aggregate function: ${q.invalidAggregate}`, e.loc);
  values(q.limit);
  values(q.offset);
  // soql/094: the activity views are read through a child list only.
  if (!child && /^(openactivity|activityhistory)$/i.test(q.from)) ck.report(`entity type ${d?.name ?? q.from} does not support query`, e.loc);
  if (!child && !d && ck.orgTypes && !ck.orgTypes.mayBeType(q.from)) ck.report(`Invalid type: Schema.${q.from}`, e.loc);
  for (const s of q.select) {
    if (s.kind === 'children') soql(ck, e, s.query, ctx, true);
    // soql/134: a date function of a field that holds no date. The org shows the query as far as its WHERE.
    const date = s.kind === 'field' && d && !d.partial && !e.text.includes('\n') ? dateFunctionOf(s.path) : undefined;
    const target = date?.path.length === 1 ? findField(d!, date.path[0]!) : undefined;
    if (date && target && target.type !== 'date' && target.type !== 'datetime' && s.kind === 'field') {
      const where = /\sWHERE\b/i.exec(e.text);
      const shown = where ? e.text.slice(0, where.index + where[0].length) : e.text;
      ck.report(`\n${shown}\n${' '.repeat(s.col - 1)}^\nERROR at Row:1:Column:${s.col}\nfield ${target.name} does not support date function ${date.fn.toUpperCase()}`, e.loc);
      return;
    }
    // soql/241: in an aliased query, a first step that is no alias, object or relationship.
    if (s.kind === 'field' && s.path.length > 1 && q.aliases && d && !d.partial && !e.text.includes('\n') && s.path[0]!.toLowerCase() !== d.name.toLowerCase() && !findRelationship(d, s.path[0]!) && !dateFunctionOf(s.path)) {
      ck.report(
        `\n${e.text}\n${' '.repeat(s.col - 1)}^\nERROR at Row:1:Column:${s.col}\nDidn't understand relationship '${s.path[0]}' in field path. If you are attempting to use a custom relationship, be sure to append the '__r' after the custom relationship name. Please reference your WSDL or the describe call for the appropriate names.`,
        e.loc,
      );
      return;
    }
    // One field on one line: other forms give other messages, not recorded yet.
    if (s.kind !== 'field' || s.path.length !== 1 || !d || d.partial || e.text.includes('\n') || findField(d, s.path[0]!) || dateFunctionOf(s.path)) continue;
    const name = s.path[0]!;
    ck.report(
      `\n${e.text}\n${' '.repeat(s.col - 1)}^\nERROR at Row:1:Column:${s.col}\nNo such column '${name}' on entity '${d.name}'. If you are attempting to use a custom field, be sure to append the '__c' after the custom field name. Please reference your WSDL or the describe call for the appropriate names.`,
      e.loc,
    );
    return;
  }
}

/** soql/133: `x IN (SELECT f FROM Obj)` needs f to be an Id or a reference. */
function semiJoinField(ck: Checker, e: A.SoqlExpr, sub: A.SoqlQuery) {
  const s = sub.select[0];
  if (sub.select.length !== 1 || s?.kind !== 'field' || s.path.length !== 1) return;
  const d = sobjectDescribe(ck, sub.from);
  const f = d && !d.partial ? findField(d, s.path[0]!) : undefined;
  if (f && f.type !== 'id' && f.type !== 'reference') ck.report(`semi join sub selects can only query id fields, cannot use: '${f.name}'`, e.loc);
}

/**
 * A Datetime field filtered by a date literal (soql/037) or a Date field by a
 * Datetime bind (soql/039) does not compile. The literal's message is recorded
 * for COUNT() queries only, where the org prints the text without `SELECT `.
 */
export function soqlDateFilter(ck: Checker, e: A.SoqlExpr, q: A.SoqlQuery, d: SObjectDescribe | undefined, c: Extract<A.SoqlCondition, { kind: 'compare' }>) {
  const f = d && !d.partial && c.path.length === 1 ? field(ck, d, c.path[0]!) : undefined;
  if (!f) return;
  if (c.value.kind === 'bind' && f.type === 'date' && isNamed(ck.types.get(c.value.expr) ?? UNKNOWN, 'Datetime')) {
    ck.report('Invalid bind expression type of Datetime for column of type Date', e.loc);
  } else if (c.value.kind === 'date' && f.type === 'datetime' && q.select.every((s) => s.kind === 'count') && /^select /i.test(e.text) && !e.text.includes('\n')) {
    const shown = e.text.slice('SELECT '.length);
    ck.report(
      `\n${shown}\n${' '.repeat(c.col - 1 - (e.text.length - shown.length))}^\nERROR at Row:1:Column:${c.col}\nvalue of filter criterion for field '${f.name}' must be of type dateTime and should not be enclosed in quotes`,
      e.loc,
    );
  }
}

/** soql/093: a record bound with a comparison (not IN) to an Id, lookup or String column does not compile. */
export function soqlRecordBind(ck: Checker, e: A.SoqlExpr, d: SObjectDescribe | undefined, c: Extract<A.SoqlCondition, { kind: 'compare' }>) {
  if (c.value.kind !== 'bind' || c.op === 'in' || c.op === 'not in' || c.fn || !d || d.partial || c.path.length !== 1) return;
  const f = field(ck, d, c.path[0]!);
  const column = f?.type === 'id' || f?.type === 'reference' ? 'Id' : f?.type === 'string' ? 'String' : undefined;
  const t = ck.types.get(c.value.expr);
  if (column && t?.kind === 'named' && t.sobject) ck.report(`Invalid bind expression type of ${t.sobject.name} for column of type ${column}`, e.loc);
}

/** A field the code being checked can see: a schema that marks fields hidden (`OrgSchema.hidesFields`) hides them from anonymous Apex, never from a class (docs/explanation/design/language.md). */
export function field(ck: Checker, d: SObjectDescribe, name: string) {
  const f = findField(d, name);
  return f?.hidden && ck.hidesFields ? undefined : f;
}

/** `List<Contact> x = [SELECT Id FROM Account]`: a query is a List of its own object, so another SObject list type is refused (case soql/076). */
export function soqlListAssignment(ck: Checker, init: A.Expr, to: StaticType, loc: A.Loc) {
  if (init.kind !== 'Soql' || to.kind !== 'named' || !isNamed(to, 'List')) return;
  const want = to.args[0];
  const from = sobjectDescribe(ck, init.query.from);
  if (!from || !want || want.kind !== 'named' || want.name === 'AggregateResult' || !want.sobject || want.sobject.name.toLowerCase() === from.name.toLowerCase()) return;
  ck.report(`Illegal assignment from List<${from.name}> to List<${want.sobject.name}>`, loc);
}

/** An SObject type by written name (`Account`, `Schema.Account`), when the mirror describes it. */
export function sobjectDescribe(ck: Checker, name: string): SObjectDescribe | undefined {
  return ck.orgTypes?.sobject(name.replace(/^schema\.(?=[^.]+$)/i, ''));
}

/** The static type of a field's values: primitives, and parent records by relationship name. unknown for the rest (Id, Date). */
export function fieldType(ck: Checker, d: SObjectDescribe, name: string): StaticType | undefined {
  const f = field(ck, d, name);
  if (f) {
    const t = fieldApexType(f);
    return PRIMITIVES[t.toLowerCase()] ? named(t) : UNKNOWN;
  }
  const found = findRelationship(d, name);
  const lookup = found?.hidden && ck.hidesFields ? undefined : found;
  // `acc.Contacts`: the child records a query fetched.
  if (!lookup) return findChildRelationship(d, name) ? UNKNOWN : undefined;
  const parent = sobjectDescribe(ck, relationshipType(lookup));
  return parent ? sobjectType(parent) : UNKNOWN;
}
