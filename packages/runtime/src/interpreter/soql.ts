// Interpreter: inline and dynamic SOQL — building the Query, bind values, semi-joins.

import type * as A from '@napex/parser';
import { ApexSyntaxError, parseSoql } from '@napex/parser';
import {
  ApexException,
  NotImplementedError,
  nowMs,
  nullPointer,
  type Query,
  type QueryCondition,
  type QuerySelect,
  type SourceLoc,
  type Value,
} from '@napex/plugin-api';
import type { UserClass } from '@napex/types';
import { compileExpr, type CodeFrame, type Interpreter, toLoc, literal } from '../interpreter.ts';
import { callMethod, nested } from './calls.ts';
import type { Build, Code } from './compiled.ts';
import { nativeContext } from './context.ts';
import { probeOf, type Probe } from './probes.ts';
import { memberAccess } from './names.ts';
import { bindsOf } from './soql-binds.ts';
import { dateLiteral, datetimeLiteral } from './soql-literals.ts';
import { syntaxMessage } from './soql-syntax.ts';

/** Where a query's bind variables get their values, and whose query it is. */
interface Binds {
  /** The class whose code queries; undefined for a script or trigger. */
  owner: UserClass | undefined;
  /** SOQL given as a string (NativeContext.query). */
  dynamic: boolean;
  value(e: A.Expr): Value;
  /** Coverage: the query's binds are evaluated and it is about to run. */
  built?: Probe;
}

/** Inline SOQL: binds are evaluated here, the query engine plugin runs the query (docs/explanation/design/data.md). */
export function soqlCode(b: Build, e: A.SoqlExpr): Code {
  const binds = new Map<A.Expr, Code>();
  for (const expr of bindsOf(e.query)) binds.set(expr, compileExpr(b, expr));
  const built = probeOf(b, e);
  return (rt, f) => {
    rt.here = e.loc;
    const value = (expr: A.Expr): Value => {
      const v = binds.get(expr)!(rt, f);
      rt.here = e.loc;
      return v;
    };
    return run(rt, e, { owner: f.owner, dynamic: false, value, built });
  };
}

function run(rt: Interpreter, e: A.SoqlExpr, binds: Binds): Value {
  const engine = rt.natives.queryEngine;
  if (!engine) throw new NotImplementedError('inline SOQL without a query engine plugin', e.loc);
  const query = buildQuery(rt, e.query, binds, e.loc);
  binds.built?.(rt);
  const v = nested(rt, () => engine(nativeContext(rt, e.loc), query));
  if (v?.t === 'Ref') v.v.queryResult = true;
  return v;
}

function buildQuery(rt: Interpreter, q: A.SoqlQuery, binds: Binds, loc: A.Loc): Query {
  const { dynamic, owner } = binds;
  if (q.unsupported) throw new NotImplementedError(`SOQL with ${q.unsupported}`, loc);
  if (q.refused) {
    // Recorded for Database.query; inline, the org's compile step refuses it with an excerpt of the query.
    if (!dynamic) throw new NotImplementedError(`inline SOQL the org refuses: ${q.refused}`, loc);
    throw new ApexException('System.QueryException', q.refused);
  }
  if (q.aggregateInWhere) {
    // The org's compile step may refuse this in inline SOQL; only the dynamic form is recorded (case soql/057).
    if (!dynamic) throw new NotImplementedError('inline SOQL with an aggregate function in WHERE', loc);
    const e = new ApexException('System.UnexpectedException', 'WHERE expressions cannot use an aggregate operator, use a HAVING clause instead');
    e.uncatchable = true;
    throw e;
  }
  // The org refuses ORDER BY toLabel at run time in the dynamic form (case soql/114); inline it is a compile error.
  if (q.invalidAggregate && dynamic) throw new ApexException('System.QueryException', `Invalid aggregate function: ${q.invalidAggregate}`);
  // Anonymous Apex refuses it, inline at compile time and in Database.query (soql/047). A class runs it inline (soql/163); in Database.query only a class below API 67 does (soql/198).
  if (q.securityEnforced && (!owner || (dynamic && (owner.apiVersion ?? Infinity) >= 67))) {
    if (!dynamic) throw new NotImplementedError('inline SOQL with WITH SECURITY_ENFORCED', loc);
    throw new ApexException('System.QueryException', 'WITH SECURITY_ENFORCED is no longer supported, use WITH USER_MODE instead.');
  }
  // The modes change nothing for the admin of the cases (soql/062, tests/Tst_WithMode). The org refuses SYSTEM_MODE in anonymous Apex (soql/064).
  if (q.accessMode === 'system' && dynamic && !owner) {
    throw new ApexException('System.SecurityException', 'Cannot use SYSTEM_MODE access level in anonymous execution of Apex.');
  }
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
    // A Set or List bound to `=` or `!=` is `IN` or `NOT IN` of its elements (case soql/162).
    const bound = (c.op === '=' || c.op === '!=') && c.value.kind === 'bind' ? soqlValue(c.value, binds, loc) : undefined;
    const collection = bound?.t === 'Ref' && (bound.v.type.name === 'Set' || bound.v.type.name === 'List');
    if (collection) c = { ...c, op: c.op === '=' ? 'in' : 'not in' };
    const value = c.value.kind === 'lastNDays'
      ? { t: 'LastNDays' as const, days: c.value.days, now: now ??= nowMs() }
      : c.value.kind === 'period'
        ? { t: 'Period' as const, name: c.value.name, unit: c.value.unit, from: c.value.from, to: c.value.to, now: now ??= nowMs() }
        : c.op === 'in' || c.op === 'not in' ? soqlList(rt, checkedAs(c.value, q), binds, loc) : soqlValue(c.value, binds, loc);
    const literal = c.value.kind === 'literal' || (c.value.kind === 'list' && c.value.items.every((x) => x.kind === 'literal'));
    return { kind: 'compare', path: c.path, op: c.op, value, ...(c.fn ? { fn: c.fn } : {}), ...(c.toLabel ? { toLabel: true as const } : {}), ...(literal ? { literal: true as const } : {}), ...(c.value.kind === 'date' || c.value.kind === 'datetime' ? { temporalLiteral: c.value.kind } : {}) };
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
    orderBy: q.orderBy,
    limit: count(q.limit),
    offset: count(q.offset),
  };
}

/** A semi-join is checked as the query it filters is, when that query asks for the user's permissions. */
function checkedAs(v: A.SoqlValue, outer: A.SoqlQuery): A.SoqlValue {
  if (v.kind !== 'subquery' || (outer.accessMode !== 'user' && !outer.securityEnforced)) return v;
  return { ...v, query: { ...v.query, ...(outer.accessMode === 'user' && { accessMode: 'user' }), ...(outer.securityEnforced && { securityEnforced: true }) } };
}

function soqlValue(v: A.SoqlValue, binds: Binds, loc: A.Loc): Value {
  if (v.kind === 'literal') return literal(v.literal);
  if (v.kind === 'date') return dateLiteral(v.text, loc);
  if (v.kind === 'datetime') return datetimeLiteral(v.text, loc);
  if (v.kind === 'bind') return binds.value(v.expr);
  throw new NotImplementedError(v.kind === 'unsupported' ? v.feature : 'a value list outside IN', loc);
}

/** A bind variable of SOQL given as a string: a key of the bind map (any case), or a local of the caller (cases soql/041-044). */
function dynamicBind(rt: Interpreter, expr: A.Expr, map: Map<string, Value> | null, caller: CodeFrame | undefined, loc: A.Loc): Value {
  if (expr.kind !== 'Name') throw new NotImplementedError('a bind variable that is not a plain name, in SOQL given as a string', loc);
  if (map) {
    const v = map.get(expr.name.toLowerCase());
    if (v === undefined) throw new ApexException('System.QueryException', `Key '${expr.name}' does not exist in the bindMap`);
    return v;
  }
  // A local of the caller, or a field of its class (Nebula Logger's SlackLoggerPlugin binds `:logs`, a field).
  const local = caller?.b.names.bound(expr.name, caller.f.locals);
  if (local !== undefined) return local;
  const member = caller && memberAccess(rt, caller.b, caller.f.owner, expr.name);
  if (member) return member.read(rt, caller.f);
  throw new ApexException('System.QueryException', `Variable does not exist: ${expr.name}`);
}

/** `IN (SELECT field FROM Other ...)`: the field's non-null values over the rows the subquery finds (case soql/063). */
function semiJoin(rt: Interpreter, sub: A.SoqlQuery, binds: Binds, loc: A.Loc): Value[] {
  const engine = rt.natives.queryEngine;
  if (!engine) throw new NotImplementedError('inline SOQL without a query engine plugin', loc);
  const [only] = sub.select;
  if (sub.select.length !== 1 || only?.kind !== 'field' || only.path.length !== 1) throw new NotImplementedError('a semi-join subquery that does not select one field of its own object', loc);
  const rows = nested(rt, () => engine(nativeContext(rt, loc), buildQuery(rt, sub, binds, loc)))!;
  const out: Value[] = [];
  const it = callMethod(rt, rows, 'iterator', [], loc)!;
  while ((callMethod(rt, it, 'hasNext', [], loc) as { v: boolean }).v) {
    const v = callMethod(rt, callMethod(rt, it, 'next', [], loc)!, 'get', [{ t: 'String', v: only.path[0]! }], loc);
    if (v !== null) out.push(v);
  }
  return out;
}

/** The values of `IN (...)` or `IN :collection`. */
function soqlList(rt: Interpreter, v: A.SoqlValue, binds: Binds, loc: A.Loc): Value[] {
  if (v.kind === 'list') return v.items.map((x) => soqlValue(x, binds, loc));
  if (v.kind === 'subquery') return semiJoin(rt, v.query, binds, loc);
  const c = soqlValue(v, binds, loc);
  if (c === null && binds.dynamic) throw nullPointer();
  if (c === null) throw new NotImplementedError('IN with a null bind', loc);
  if (c.t !== 'Ref') return [c];
  const out: Value[] = [];
  const it = callMethod(rt, c, 'iterator', [], loc)!;
  while ((callMethod(rt, it, 'hasNext', [], loc) as { v: boolean }).v) out.push(callMethod(rt, it, 'next', [], loc));
  return out;
}

const parsed = new Map<string, A.SoqlExpr>();

/** The parse of a query text, made once: tests ask the same queries many times, and the AST is read-only. */
function parsedSoql(text: string, file: string): A.SoqlExpr {
  const key = `${file}\0${text}`;
  let e = parsed.get(key);
  if (!e) {
    e = parseSoql(text, file);
    // A text with an Id in it is new each time.
    if (parsed.size >= 5000) parsed.clear();
    parsed.set(key, e);
  }
  return e;
}

/** SOQL given as a string, run as inline SOQL is (Database.query). */
export function dynamicQuery(rt: Interpreter, text: string, loc: SourceLoc, map: Map<string, Value> | null, caller: CodeFrame | undefined): Value {
  let e: A.SoqlExpr;
  const eof = () => new ApexException('System.QueryException', "unexpected token: '<EOF>'");
  // The grammar takes a trailing WHERE for an alias of the object.
  if (/\swhere\s*$/i.test(text)) throw eof();
  try {
    e = parsedSoql(text, loc.file);
  } catch (err) {
    if (!(err instanceof ApexSyntaxError)) throw err;
    // A query that stops short: the org names the end of the text (case soql/045). Other syntax errors are not recorded.
    if (err.errors.some((x) => x.message.includes("'<EOF>'"))) throw eof();
    // HAVING needs a GROUP BY before it (case soql/055).
    if (err.errors.some((x) => /^unexpected text after the query: HAVING\b/i.test(x.message))) throw new ApexException('System.QueryException', "unexpected token: 'HAVING'");
    // WITH after LIMIT, or WHERE after WITH (cases soql/064, tests/Tst_WithMode).
    const misplaced = err.errors.map((x) => /^unexpected text after the query: (WITH|WHERE)\b/i.exec(x.message)?.[1]).find((x) => x);
    if (misplaced) throw new ApexException('System.QueryException', `unexpected token: '${misplaced.toUpperCase()}'`);
    // A word where an operator belongs, `==`, a bare word as a value (cases soql/190, 191).
    const message = syntaxMessage(text);
    if (message !== undefined) throw new ApexException('System.QueryException', message);
    throw new NotImplementedError(`SOQL string the parser rejects: ${text}`, loc);
  }
  const at = toLoc(loc);
  return run(rt, { ...e, loc: at }, { owner: caller?.f.owner, dynamic: true, value: (expr) => dynamicBind(rt, expr, map, caller, at) });
}
