// Interpreter: inline and dynamic SOQL — building the Query, bind values, semi-joins.

import type { CodeFrame } from '../program/scope.ts';
import type { Run, Probe } from '../run/run.ts';
import type * as A from '@napex/apex-parser';
import { ApexSyntaxError, INVALID_ESCAPE, parseSoql } from '@napex/apex-parser';
import { ApexException, NotImplementedError, dateFunctionOf, nowMs, nullPointer, uncatchableException, type Query, type QueryCondition, type QuerySelect, type SourceLoc, type Value } from '@napex/apex-model';
import type { UserClass } from '@napex/apex-type-checker';
import { literal } from '../operators/literals.ts';
import { callMethod } from '../calls/calls.ts';
import { nested } from '../calls/frames.ts';
import { dateLiteral, datetimeLiteral } from './soql-literals.ts';
import { picklistValues } from './soql-picklist-values.ts';
import { syntaxMessage } from './soql-syntax.ts';
import { memberNamed } from '../program/names.ts';
import { accessOf } from '../calls/members.ts';

export interface Binds {
  owner: UserClass | undefined;
  dynamic: boolean;
  value(e: A.Expr): Value;
  declaredType?(e: A.Expr): string | undefined;
  built?: Probe;
}

export function runQuery(rt: Run, e: A.SoqlExpr, binds: Binds): Value {
  const engine = rt.program.natives.queryEngine;
  if (!engine) throw new NotImplementedError('inline SOQL without a query engine', e.loc);
  const query = buildQuery(rt, e.query, binds, e.loc);
  binds.built?.(rt);
  const v = nested(rt, () => engine(rt.context(e.loc), query));
  if (v?.t === 'Ref') {
    v.v.queryResult = true;
    rt.allocate(rt.sizeOf(v));
  }
  return v;
}

function buildQuery(rt: Run, q: A.SoqlQuery, binds: Binds, loc: A.Loc): Query {
  const { dynamic, owner } = binds;
  if (q.unsupported) throw new NotImplementedError(`SOQL with ${q.unsupported}`, loc);
  if (q.refused) {
    if (!dynamic) throw new NotImplementedError(`inline SOQL the org refuses: ${q.refused}`, loc);
    throw new ApexException('System.QueryException', q.refused);
  }
  if (q.aggregateInWhere) {
    if (!dynamic) throw new NotImplementedError('inline SOQL with an aggregate function in WHERE', loc);
    const e = new ApexException('System.UnexpectedException', 'WHERE expressions cannot use an aggregate operator, use a HAVING clause instead');
    e.uncatchable = true;
    e.caughtInQueryLoop = true;
    throw e;
  }
  if (q.invalidAggregate && dynamic) throw new ApexException('System.QueryException', `Invalid aggregate function: ${q.invalidAggregate}`);
  if (q.securityEnforced && (!owner || (dynamic && (owner.apiVersion ?? Infinity) >= 67))) {
    if (!dynamic) throw new NotImplementedError('inline SOQL with WITH SECURITY_ENFORCED', loc);
    throw new ApexException('System.QueryException', 'WITH SECURITY_ENFORCED is no longer supported, use WITH USER_MODE instead.');
  }
  if (q.accessMode === 'system' && dynamic && !owner && q.from.toLowerCase() !== 'entitydefinition') {
    throw new ApexException('System.SecurityException', 'Cannot use SYSTEM_MODE access level in anonymous execution of Apex.');
  }
  if (!dynamic && q.select.some((s) => s.kind === 'children' && s.query.select.some((x) => x.kind === 'field' && dateFunctionOf(x.path)))) throw new NotImplementedError('inline SOQL with a date function selected in a subquery', loc);
  const count = (v: A.SoqlValue | undefined): number | undefined => {
    if (!v) return undefined;
    const n = soqlValue(v, binds, loc);
    if (n?.t !== 'Integer') throw new NotImplementedError('LIMIT or OFFSET that is not an Integer', loc);
    return n.v;
  };
  let now: number | undefined;
  const cond = (c: A.SoqlCondition): QueryCondition => {
    if (c.kind === 'not') return { kind: 'not', item: cond(c.item) };
    if (c.kind !== 'compare') return { kind: c.kind, items: c.items.map(cond) };
    const bound = (c.op === '=' || c.op === '!=') && c.value.kind === 'bind' ? soqlValue(c.value, binds, loc) : undefined;
    const collection = bound?.t === 'Ref' && (bound.v.type.name === 'Set' || bound.v.type.name === 'List');
    if (bound === null && c.value.kind === 'bind' && binds.declaredType?.(c.value.expr) === 'list') throw nullPointer();
    if (collection) c = { ...c, op: c.op === '=' ? 'in' : 'not in' };
    if (c.op === 'like') return likeCondition(rt, c, binds, loc);
    const picks = c.op === 'includes' || c.op === 'excludes';
    const semiJoin = c.value.kind === 'subquery' && !picks ? buildQuery(rt, c.value.query, binds, loc) : undefined;
    const value = picks
      ? picklistValues(c.value, dynamic, (v) => soqlValue(v, binds, loc), loc)
      : c.value.kind === 'subquery'
      ? []
      : c.value.kind === 'lastNDays'
      ? { t: 'LastNDays' as const, days: c.value.days, now: now ??= nowMs() }
      : c.value.kind === 'period'
        ? { t: 'Period' as const, name: c.value.name, unit: c.value.unit, from: c.value.from, to: c.value.to, now: now ??= nowMs() }
        : c.op === 'in' || c.op === 'not in' ? soqlList(rt, c.value, binds, loc) : soqlValue(c.value, binds, loc);
    const literal = c.value.kind === 'literal' || (c.value.kind === 'list' && c.value.items.every((x) => x.kind !== 'bind'));
    return { kind: 'compare', path: c.path, op: c.op, value, ...(semiJoin ? { semiJoin } : {}), ...(c.fn ? { fn: c.fn } : {}), ...(c.toLabel ? { toLabel: true as const } : {}), ...(literal ? { literal: true as const } : {}), ...(c.value.kind === 'date' || c.value.kind === 'datetime' ? { temporalLiteral: c.value.kind } : {}) };
  };
  return {
    from: q.from,
    ...(q.joins ? { joins: q.joins } : {}),
    select: q.select.map(
      (s): QuerySelect =>
        s.kind === 'children'
          ? { kind: 'children', query: buildQuery(rt, s.query, binds, loc) }
          : s.kind === 'typeof'
            ? { kind: 'typeof', path: s.path, whens: s.whens, ...(s.else ? { else: s.else } : {}) }
            : s.kind === 'count'
            ? s
            : s.kind === 'aggregate'
              ? { kind: 'aggregate', fn: s.fn, path: s.path, ...(s.alias ? { alias: s.alias } : {}) }
              : { kind: 'field', path: s.path, ...(s.alias ? { alias: s.alias } : {}), ...(s.toLabel ? { toLabel: true as const } : {}), ...(s.format ? { format: true as const } : {}) },
    ),
    ...(q.where ? { where: cond(q.where) } : {}),
    ...(q.groupBy ? { groupBy: q.groupBy } : {}),
    ...(q.grouping ? { grouping: q.grouping } : {}),
    ...(q.having ? { having: cond(q.having) } : {}),
    ...(q.allRows ? { allRows: true as const } : {}),
    ...(q.accessMode === 'system' ? { mode: 'system' as const } : {}),
    ...(q.accessMode === 'user' ? { userMode: true as const } : {}),
    ...(q.securityEnforced ? { securityEnforced: true as const } : {}),
    ...(q.forUpdate ? { forUpdate: true as const } : {}),
    orderBy: q.orderBy,
    limit: count(q.limit),
    offset: count(q.offset),
  };
}

function likeCondition(rt: Run, c: Extract<A.SoqlCondition, { kind: 'compare' }>, binds: Binds, loc: A.Loc): QueryCondition {
  const refused = refusedPattern(c.value);
  if (refused !== undefined && !binds.dynamic) throw new NotImplementedError(`inline SOQL the org refuses: ${refused}`, loc);
  if (refused !== undefined) throw new ApexException('System.QueryException', refused);
  const bound = soqlValue(c.value, binds, loc);
  const collection = bound?.t === 'Ref' && (bound.v.type.name === 'Set' || bound.v.type.name === 'List') ? bound : undefined;
  return {
    kind: 'compare',
    path: c.path,
    op: c.op,
    ...(collection ? { value: elementsOf(rt, collection, loc), elementType: collection.v.type.args[0]?.name ?? 'Object' } : { value: bound }),
    ...(c.fn ? { fn: c.fn } : {}),
    ...(c.toLabel ? { toLabel: true as const } : {}),
    ...(c.value.kind === 'literal' ? { literal: true as const } : {}),
  };
}

function refusedPattern(v: A.SoqlValue): string | undefined {
  if (v.kind === 'list') return "unexpected token: '('";
  if (v.kind !== 'literal') return undefined;
  if (v.literal.type === 'Null') return "unexpected token: 'null'";
  return v.literal.value === '' ? 'invalid LIKE value: ' : undefined;
}

function soqlValue(v: A.SoqlValue, binds: Binds, loc: A.Loc): Value {
  if (v.kind === 'literal') return literal(v.literal);
  if (v.kind === 'date') return dateLiteral(v.text, loc);
  if (v.kind === 'datetime') return datetimeLiteral(v.text, loc);
  if (v.kind === 'bind') return binds.value(v.expr);
  throw new NotImplementedError(v.kind === 'unsupported' ? v.feature : 'a value list outside IN', loc);
}

function dynamicBind(rt: Run, expr: A.Expr, map: Map<string, Value> | null, caller: CodeFrame | undefined, loc: A.Loc): Value {
  if (expr.kind !== 'Name') throw new NotImplementedError('a bind variable that is not a plain name, in SOQL given as a string', loc);
  if (map) {
    const v = map.get(expr.name.toLowerCase());
    if (v === undefined) throw new ApexException('System.QueryException', `Key '${expr.name}' does not exist in the bindMap`);
    return v;
  }
  const found = nameAt(rt, expr.name, caller);
  if (found !== undefined) return found;
  throw new ApexException('System.QueryException', `Variable does not exist: ${expr.name}`);
}

export function nameAt(rt: Run, name: string, caller: CodeFrame | undefined): Value | undefined {
  const local = caller?.b.names.bound(name, caller.f.locals);
  if (local !== undefined) return local;
  const member = caller && memberNamed(rt.program, caller.b, caller.f.owner, name, rt.scriptFrame);
  return member ? accessOf(member).read(rt, caller.f) : undefined;
}

function soqlList(rt: Run, v: A.SoqlValue, binds: Binds, loc: A.Loc): Value[] {
  if (v.kind === 'list') return v.items.map((x) => soqlValue(x, binds, loc));
  const c = soqlValue(v, binds, loc);
  if (c === null) return nullCollection(v, binds, loc);
  return c.t === 'Ref' ? elementsOf(rt, c, loc) : [c];
}

function nullCollection(v: A.SoqlValue, binds: Binds, loc: A.Loc): Value[] {
  if (v.kind === 'literal') throw new NotImplementedError('IN with a written null', loc);
  const type = v.kind === 'bind' ? binds.declaredType?.(v.expr) : undefined;
  if (binds.dynamic || type === 'list') throw nullPointer();
  if (type === 'set') return [null];
  throw new NotImplementedError('IN with a null bind that is neither a List nor a Set', loc);
}

function elementsOf(rt: Run, c: Exclude<Value, null>, loc: A.Loc): Value[] {
  const out: Value[] = [];
  const it = callMethod(rt, c, 'iterator', [], loc)!;
  while ((callMethod(rt, it, 'hasNext', [], loc) as { v: boolean }).v) out.push(callMethod(rt, it, 'next', [], loc));
  return out;
}

const parsed = new Map<string, A.SoqlExpr>();

function parsedSoql(text: string, file: string): A.SoqlExpr {
  const key = `${file}\0${text}`;
  let e = parsed.get(key);
  if (!e) {
    e = parseSoql(text, file);
    if (parsed.size >= 5000) parsed.clear();
    parsed.set(key, e);
  }
  return e;
}

function dynamicSoql(rt: Run, text: string, loc: SourceLoc, map: Map<string, Value> | null, caller: CodeFrame | undefined): [A.SoqlExpr, Binds] {
  let e: A.SoqlExpr;
  const eof = () => new ApexException('System.QueryException', "unexpected token: '<EOF>'");
  if (/\swhere\s*$/i.test(text)) throw eof();
  try {
    e = parsedSoql(text, loc.file);
  } catch (err) {
    if (!(err instanceof ApexSyntaxError)) throw err;
    if (err.errors.some((x) => x.message.includes("'<EOF>'"))) throw eof();
    if (err.errors.some((x) => /^unexpected text after the query: HAVING\b/i.test(x.message))) throw new ApexException('System.QueryException', "unexpected token: 'HAVING'");
    const misplaced = err.errors.map((x) => /^unexpected text after the query: (WITH|WHERE)\b/i.exec(x.message)?.[1]).find((x) => x);
    if (misplaced) throw new ApexException('System.QueryException', `unexpected token: '${misplaced.toUpperCase()}'`);
    if (err.errors.some((x) => x.message === INVALID_ESCAPE)) throw new ApexException('System.QueryException', INVALID_ESCAPE);
    const call = err.errors.find((x) => x.nestedIn);
    if (call?.nestedIn === 'select') throw new ApexException('System.QueryException', call.message);
    if (call) throw Object.assign(uncatchableException('System.UnexpectedException', call.message), { caughtInQueryLoop: true });
    const message = syntaxMessage(text);
    if (message !== undefined) throw new ApexException('System.QueryException', message);
    throw new NotImplementedError(`SOQL string the parser rejects: ${text}`, loc);
  }
  const at = loc;
  return [{ ...e, loc: at }, { owner: caller?.f.owner, dynamic: true, value: (expr) => dynamicBind(rt, expr, map, caller, at) }];
}

export function dynamicQuery(rt: Run, text: string, loc: SourceLoc, map: Map<string, Value> | null, caller: CodeFrame | undefined): Value {
  return runQuery(rt, ...dynamicSoql(rt, text, loc, map, caller));
}

export function queryOf(rt: Run, text: string, loc: SourceLoc, map: Map<string, Value> | null, caller?: CodeFrame): Query {
  const [e, binds] = dynamicSoql(rt, text, loc, map, caller);
  return buildQuery(rt, e.query, binds, e.loc);
}
