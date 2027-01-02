// Mapper: SOQL — queries, WHERE and HAVING conditions, values.

import {
  BoundExpressionContext,
  ComparisonOperatorContext,
  ConditionalExpressionContext,
  FieldNameContext,
  FieldNameListContext,
  LogicalExpressionContext,
  QueryContext,
  SoqlFunctionContext,
  SubQueryContext,
  TypeOfContext,
  ValueContext,
  WhereConditionalExpressionContext,
  WhereLogicalExpressionContext,
} from '@apexdevtools/apex-parser';
import type { ParserRuleContext, TerminalNode } from 'antlr4';
import type { AggregateFn, QueryOp } from '@napex/apex-model';
import type * as A from '../ast.ts';
import { Mapper, AGGREGATE_IN_WHERE, aggregateOf } from './mapper.ts';
import { queryString } from './string-escapes.ts';
import { mapExpr } from './expressions.ts';
import { mapSoqlDateLiteral } from './soql-dates.ts';
import { mapSoqlFrom, resolveAliases } from './soql-from.ts';

function isToLabel(fn: { getText(): string } | null | undefined): boolean {
  return /^tolabel\(/i.test(fn?.getText() ?? '');
}

function dateFunctionPath(mp: Mapper, fn: SoqlFunctionContext | null | undefined): { path: string[]; field: FieldNameContext } | undefined {
  const name = fn?.CALENDAR_YEAR() ? 'CALENDAR_YEAR' : fn?.FISCAL_YEAR() ? 'FISCAL_YEAR' : undefined;
  const arg = name ? fn!.dateFieldName() : undefined;
  if (!arg || arg.CONVERT_TIMEZONE() || !arg.fieldName()) return undefined;
  return { path: [`${name}(${mapSoqlPath(mp, arg.fieldName()).join('.')})`], field: arg.fieldName() };
}

const LEAD_LOOKBACK = 200;

const DATE_CALL = /^(calendar_(?:month|quarter|year)|day_in_(?:month|week|year)|day_only|fiscal_(?:month|quarter|year)|hour_in_day|week_in_(?:month|year))\(/i;

function noteDateCall(mp: Mapper, out: A.SoqlQuery, fn: SoqlFunctionContext | null | undefined, clause: A.SoqlDateCall['clause'], col: (ctx: ParserRuleContext) => number, value?: A.SoqlValue) {
  const name = DATE_CALL.exec(fn?.getText() ?? '')?.[1];
  const arg = name ? fn!.dateFieldName() : undefined;
  if (!arg || arg.CONVERT_TIMEZONE() || !arg.fieldName()) return;
  (out.dateCalls ??= []).push({ fn: name!.toUpperCase(), path: mapSoqlPath(mp, arg.fieldName()), col: col(arg.fieldName()), clause, ...(value && { value }) });
}

export function mapSoql(mp: Mapper, q: QueryContext, loc: A.Loc): A.SoqlExpr {
  const start = q.start.start;
  const text = q.start.getInputStream()!.getText(start, q.stop!.stop);
  const col = (ctx: ParserRuleContext) => ctx.start.start - start + 1;
  const lead = /\[(\s*)$/.exec(q.start.getInputStream()!.getText(Math.max(0, start - LEAD_LOOKBACK), start - 1))?.[1];
  return { kind: 'Soql', query: mapQuery(mp, q, col), text, loc, ...(lead && { lead }) };
}

function mapQuery(mp: Mapper, q: QueryContext | SubQueryContext, col: (ctx: ParserRuleContext) => number): A.SoqlQuery {
  const out: A.SoqlQuery = { select: [], from: '', orderBy: [] };
  const gap = (feature: string) => (out.unsupported ??= feature);
  const entries = q instanceof QueryContext ? q.selectList().selectEntry_list() : q.subFieldList().subFieldEntry_list();
  for (const e of entries) {
    const alias = q instanceof QueryContext ? e.soqlId()?.getText() : undefined;
    if (e.soqlId() && alias === undefined) gap('an alias in SELECT');
    const fn = e.soqlFunction();
    const agg = fn ? aggregateOf(fn) : undefined;
    const date = q instanceof QueryContext ? dateFunctionPath(mp, fn) : undefined;
    if (q instanceof QueryContext) noteDateCall(mp, out, fn, 'select', col);
    if (/^fields\((all|custom)\)$/i.test(fn?.getText() ?? '')) out.allFields = true;
    if (e.fieldName()) out.select.push({ kind: 'field', path: mapSoqlPath(mp, e.fieldName()), col: col(e.fieldName()), ...(alias ? { alias } : {}) });
    else if (fn?.COUNT() && !fn.fieldName()) out.select.push({ kind: 'count' });
    else if (fn && agg && !(q instanceof SubQueryContext)) out.select.push({ kind: 'aggregate', fn: agg, path: mapSoqlPath(mp, fn.fieldName()), col: col(fn.fieldName()), ...(alias ? { alias } : {}) });
    else if (date) out.select.push({ kind: 'field', path: date.path, col: col(date.field), ...(alias ? { alias } : {}) });
    else if (e.typeOf() && q instanceof QueryContext) out.select.push(mapTypeOf(mp, e.typeOf(), col));
    else if (e.subQuery()) out.select.push({ kind: 'children', query: mapQuery(mp, e.subQuery(), col) });
    else if (fn?.fieldName() && isToLabel(fn)) out.select.push({ kind: 'field', path: mapSoqlPath(mp, fn.fieldName()), col: col(fn.fieldName()), toLabel: true, ...(alias ? { alias } : {}) });
    else if (fn?.fieldName() && /^format\(/i.test(fn.getText())) out.select.push({ kind: 'field', path: mapSoqlPath(mp, fn.fieldName()), col: col(fn.fieldName()), format: true, ...(alias ? { alias } : {}) });
    else if (isToLabel(fn)) gap('toLabel() in SELECT');
    else gap(`'${e.getText()}' in SELECT`);
  }
  const from = q.fromNameList();
  const clause = mapSoqlFrom(from);
  out.from = clause.from;
  out.fromCol = col(from);
  if (clause.unsupported) gap(clause.unsupported);
  if (clause.refused) out.refused = clause.refused;
  const forClause = q.forClauses()?.getText().replace(/\s+/g, '').toUpperCase() ?? '';
  if (forClause.includes('FORUPDATE')) out.forUpdate = true;
  if (forClause && forClause !== 'FORUPDATE') gap('FOR VIEW, FOR REFERENCE or FOR UPDATE');
  const whereGap = (feature: string) => (feature === AGGREGATE_IN_WHERE ? (out.aggregateInWhere = true) : gap(feature));
  if (q.whereClause()) out.where = mapSoqlWhere(mp, q.whereClause().whereLogicalExpression(), col, whereGap, (fn, value) => noteDateCall(mp, out, fn, 'where', col, value));
  for (const o of q.orderByClause()?.fieldOrderList().fieldOrder_list() ?? []) {
    const agg = o.soqlFunction() ? aggregateOf(o.soqlFunction()) : undefined;
    if (o.fieldName()) out.orderBy.push({ path: mapSoqlPath(mp, o.fieldName()), col: col(o.fieldName()), desc: !!o.DESC(), nullsLast: !!o.LAST() });
    else if (agg) out.orderBy.push({ path: mapSoqlPath(mp, o.soqlFunction().fieldName()), col: col(o.soqlFunction()), desc: !!o.DESC(), nullsLast: !!o.LAST(), fn: agg });
    else if (dateFunctionPath(mp, o.soqlFunction())) out.orderBy.push({ path: dateFunctionPath(mp, o.soqlFunction())!.path, col: col(o.soqlFunction()), desc: !!o.DESC(), nullsLast: !!o.LAST() });
    else if (isToLabel(o.soqlFunction())) out.invalidAggregate = 'toLabel';
    else gap('ORDER BY a function');
  }
  const bound = (c: { IntegerLiteral(): TerminalNode | null; boundExpression(): BoundExpressionContext | null }): A.SoqlValue =>
    c.boundExpression()
      ? { kind: 'bind', expr: mapExpr(mp, c.boundExpression()!.expression()) }
      : { kind: 'literal', literal: { kind: 'Literal', type: 'Integer', value: c.IntegerLiteral()!.getText(), loc: mp.loc(q) } };
  if (q.limitClause()) out.limit = bound(q.limitClause());
  if (q instanceof QueryContext) {
    if (q.offsetClause()) out.offset = bound(q.offsetClause());
    if (q.usingScope()) gap('USING SCOPE');
    if (q.withClause()) {
      const w = q.withClause().getText().replace(/\s+/g, '').toUpperCase();
      if (w === 'WITHSECURITY_ENFORCED') out.securityEnforced = true;
      else if (w === 'WITHUSER_MODE') out.accessMode = 'user';
      else if (w === 'WITHSYSTEM_MODE') out.accessMode = 'system';
      else gap('WITH');
    }
    const group = q.groupByClause();
    if (group) {
      if (group.ROLLUP() || group.CUBE()) out.grouping = group.ROLLUP() ? 'rollup' : 'cube';
      out.groupBy = [];
      for (const g of group.fieldGroupByList().fieldGroupBy_list()) {
        (out.groupByCols ??= []).push(col(g));
        noteDateCall(mp, out, g.soqlFunction(), 'group', col);
        if (g.fieldName()) out.groupBy.push(mapSoqlPath(mp, g.fieldName()));
        else if (dateFunctionPath(mp, g.soqlFunction())) out.groupBy.push(dateFunctionPath(mp, g.soqlFunction())!.path);
        else gap('GROUP BY a function');
      }
      if (group.logicalExpression()) out.having = mapSoqlHaving(mp, group.logicalExpression(), col, gap);
    }
    if (q.allRowsClause()) out.allRows = true;
    if (q.UPDATE()) gap('UPDATE TRACKING or VIEWSTAT');
    if (q.setOptionsClause()) gap('SET OPTIONS');
  } else if (q.UPDATE()) gap('UPDATE TRACKING or VIEWSTAT');
  resolveAliases(out, clause);
  return out;
}

function mapTypeOf(mp: Mapper, t: TypeOfContext, col: (ctx: ParserRuleContext) => number): A.SoqlSelect {
  const fields = (l: FieldNameListContext) => l.fieldName_list().map((f) => mapSoqlPath(mp, f));
  const els = t.elseClause();
  return {
    kind: 'typeof',
    path: mapSoqlPath(mp, t.fieldName()),
    whens: t.whenClause_list().map((w) => ({ type: w.fieldName().getText(), fields: fields(w.fieldNameList()), col: col(w.fieldName()) })),
    ...(els ? { else: fields(els.fieldNameList()) } : {}),
    col: col(t.fieldName()),
  };
}

export function mapSoqlHaving(mp: Mapper, e: LogicalExpressionContext, col: (ctx: ParserRuleContext) => number, gap: (f: string) => void): A.SoqlCondition {
  const items = e.conditionalExpression_list().map((c) => mapSoqlHavingCond(mp, c, col, gap));
  if (e.NOT()) items[0] = { kind: 'not', item: items[0]! };
  if (items.length === 1) return items[0]!;
  if (e.SOQLAND_list().length && e.SOQLOR_list().length) gap('AND and OR in one condition without parentheses');
  return { kind: e.SOQLOR_list().length ? 'or' : 'and', items };
}

function mapSoqlHavingCond(mp: Mapper, c: ConditionalExpressionContext, col: (ctx: ParserRuleContext) => number, gap: (f: string) => void): A.SoqlCondition {
  if (c.logicalExpression()) return mapSoqlHaving(mp, c.logicalExpression(), col, gap);
  const f = c.fieldExpression();
  const fn = f.soqlFunction() ? aggregateOf(f.soqlFunction()) : undefined;
  const field = fn ? f.soqlFunction().fieldName() : f.fieldName();
  if (!field) {
    gap('a HAVING condition on a function or formula');
    return { kind: 'and', items: [] };
  }
  return mapSoqlCompare(mp, field, f.comparisonOperator(), f.value(), { col, gap, fn });
}

export function mapSoqlPath(mp: Mapper, f: FieldNameContext): string[] {
  return f.soqlId_list().map((id) => id.getText());
}

type NoteCall = (fn: SoqlFunctionContext, value: A.SoqlValue) => void;

function mapSoqlWhere(mp: Mapper, e: WhereLogicalExpressionContext, col: (ctx: ParserRuleContext) => number, gap: (f: string) => void, note: NoteCall): A.SoqlCondition {
  const items = e.whereConditionalExpression_list().map((c) => mapSoqlCond(mp, c, col, gap, note));
  if (e.NOT()) items[0] = { kind: 'not', item: items[0]! };
  if (items.length === 1) return items[0]!;
  if (e.SOQLAND_list().length && e.SOQLOR_list().length) gap('AND and OR in one condition without parentheses');
  return { kind: e.SOQLOR_list().length ? 'or' : 'and', items };
}

function mapSoqlCond(mp: Mapper, c: WhereConditionalExpressionContext, col: (ctx: ParserRuleContext) => number, gap: (f: string) => void, note: NoteCall): A.SoqlCondition {
  if (c.whereLogicalExpression()) return mapSoqlWhere(mp, c.whereLogicalExpression(), col, gap, note);
  const w = c.whereFieldExpression();
  const f = w.fieldExpression();
  const field = f?.fieldName() ?? null;
  if (f?.soqlFunction() && aggregateOf(f.soqlFunction())) {
    gap(AGGREGATE_IN_WHERE);
    return { kind: 'and', items: [] };
  }
  const label = f?.soqlFunction()?.fieldName() && isToLabel(f.soqlFunction()) ? f.soqlFunction().fieldName() : undefined;
  if (f && label) return mapSoqlCompare(mp, label, f.comparisonOperator(), f.value(), { col, gap, toLabel: true });
  const date = dateFunctionPath(mp, f?.soqlFunction());
  if (f && date) return mapSoqlCompare(mp, date.field, f.comparisonOperator(), f.value(), { col, gap, path: date.path });
  if (f?.soqlFunction() && f.value()) note(f.soqlFunction(), mapSoqlValue(mp, f.value(), col, f.comparisonOperator()));
  if (!f || !field) {
    gap('a WHERE condition on a function or formula');
    return { kind: 'and', items: [] };
  }
  return mapSoqlCompare(mp, field, f.comparisonOperator(), f.value(), { col, gap });
}

interface CompareOptions {
  col: (ctx: ParserRuleContext) => number;
  gap: (f: string) => void;
  fn?: AggregateFn;
  toLabel?: true;
  path?: string[];
}

function mapSoqlCompare(mp: Mapper, field: FieldNameContext, operator: ComparisonOperatorContext, value: ValueContext, { col, gap, fn, toLabel, path }: CompareOptions): A.SoqlCondition {
  const opText = operator.getText().toLowerCase();
  const ops: Record<string, QueryOp> = { '=': '=', '!=': '!=', '<>': '!=', '<': '<', '>': '>', '<=': '<=', '>=': '>=', like: 'like', in: 'in', notin: 'not in', includes: 'includes', excludes: 'excludes' };
  const op = ops[opText];
  if (!op) gap(`the SOQL operator ${opText}`);
  return { kind: 'compare', path: path ?? mapSoqlPath(mp, field), col: col(field), op: op ?? '=', value: mapSoqlValue(mp, value, col, operator), ...(fn ? { fn } : {}), ...(toLabel ? { toLabel } : {}) };
}

function mapSoqlValue(mp: Mapper, v: ValueContext, col: (ctx: ParserRuleContext) => number, operator: ComparisonOperatorContext): A.SoqlValue {
  const loc = mp.loc(v);
  const lit = (type: A.LiteralType, value: string | boolean | null): A.SoqlValue => ({ kind: 'literal', literal: { kind: 'Literal', type, value, loc } });
  if (v.NULL()) return lit('Null', null);
  if (v.BooleanLiteral()) return lit('Boolean', v.BooleanLiteral().getText().toLowerCase() === 'true');
  if (v.StringLiteral()) return lit('String', queryString(mp, v.StringLiteral().getText().slice(1, -1), v, !!operator.LIKE()));
  if (v.IntegerLiteral()) return lit('Integer', v.IntegerLiteral().getText());
  if (v.signedNumber()) {
    const t = v.signedNumber().getText();
    return lit(/[.eE]/.test(t) ? 'Decimal' : 'Integer', t.replace(/^\+/, ''));
  }
  const formula = v.dateFormula();
  if (formula) return mapSoqlDateLiteral(formula.getText()) ?? { kind: 'unsupported', feature: `the SOQL date literal ${formula.getText()}` };
  if (v.DateTimeLiteral()) return { kind: 'datetime', text: v.DateTimeLiteral().getText() };
  if (v.DateLiteral()) {
    const text = v.DateLiteral().getText();
    return /^\d{4}-\d{2}-\d{2}$/.test(text) ? { kind: 'date', text } : { kind: 'unsupported', feature: `the SOQL date literal ${text}` };
  }
  if (v.subQuery()) return { kind: 'subquery', query: mapQuery(mp, v.subQuery(), col) };
  if (v.boundExpression()) return { kind: 'bind', expr: mapExpr(mp, v.boundExpression().expression()) };
  if (v.valueList()) return { kind: 'list', items: v.valueList().value_list().map((x) => mapSoqlValue(mp, x, col, operator)) };
  return { kind: 'unsupported', feature: `the SOQL value ${v.getText()}` };
}
