// Governor limits for DML and SOQL (cases limits/*, triggers/019, tests/Tst_Limits): the counts
// Limits.get* report, and the LimitException that follows the limit. Counts are kept per limit
// context: the method's, then Test.startTest's, and a fresh one for each async job.
//
// What the org counts (recorded):
//  - A DML statement is 1 statement and one row per record in the list, however it ends: a failed
//    row, an all-or-none failure, a null Id or the same record twice still count. An empty list does
//    not, nor does a null record. A trigger's DML counts in the same context. Cascaded deletes do not.
//  - Database.setSavepoint and Database.rollback are a DML statement each, with no rows.
//  - A query is 1, counted once it has run: one the org refuses (bad field or object) is not. Rows are
//    the records returned, a child subquery's included; COUNT() is always 1 row; an aggregate query is
//    its result rows (groups); parent fields add none. Database.query and countQuery count the same.
//  - A query locator (Database.getQueryLocator, with a string or a [SELECT] list) is 1 query, counted once it has
//    run, but no query rows: its rows are Limits.getQueryLocatorRows instead (0 for an empty result), added up
//    in the context like the other counts (case limits/012, tests/Tst_LimitsMore).
//  - Limits.getLimitAggregateQueries is 300, and 600 in an async job (the query limit's 100 and 200 doubled);
//    getLimitQueryLocatorRows is 10000 in both. Neither changes after a query (case limits/011).
//  - The 151st DML statement, the 10001st DML row and the 101st query are an uncatchable
//    System.LimitException. Anything past that, in an async job, or over the query row limit
//    is not recorded and is a NotImplementedError.
//  - A SOSL search (inline or Search.query) is 1 SOSL query and no SOQL query. A @future call is 1 future call and 1 async
//    call, a Queueable job 1 async call, counted in the context that enqueues it (a job's own start at 0). An aggregate
//    query of any shape leaves Limits.getAggregateQueries at 0 (case limits/016). Anything past these limits is not
//    recorded and is a NotImplementedError.
//  - The limits (cases limits/015, tests/Tst_LimitsAsync): SOSL 20, future calls 50, mobile push 10, cursors 50 with 50,000,000
//    rows and 100 fetch calls, pagination cursors 50 with 100,000 rows; async calls 200, and 51 in an async job; CPU 10,000 ms
//    and heap 10,000,000 bytes, 60,000 ms and 25,000,000 in an async job.
//  - Cursors (Database.getCursor) are not modelled, so their counts stay 0.
//  - CPU time and heap size are machine values (docs/explanation/design/principles.md): Limits.getCpuTime and getHeapSize report 0.

import { ApexException, NotImplementedError, integer, sobjectOf, type NativeContext, type Registry, type Value } from '@napex/plugin-api';
import { aggregateRowsOf } from './aggregate-rows.ts';

interface Counts {
  dmlStatements: number;
  dmlRows: number;
  queries: number;
  queryRows: number;
  queryLocatorRows: number;
  soslQueries: number;
  asyncCalls: number;
  futureCalls: number;
  /** EventBus.publish calls of events that publish immediately (case tests/Tst_PublishImmediateCount). */
  publishImmediate: number;
  /** A job with the limits of a synchronous transaction: a scheduled one (case tests/Tst_ScheduleMore context). */
  sync?: boolean;
}

interface LimitState {
  /** The result of the query that ran last: a [SELECT] list that Database.getQueryLocator takes is that result. */
  lastResult?: Value;
  /** The method's counts, then Test.startTest's. */
  contexts: Counts[];
  /** Async jobs running, innermost last: each has counts of its own. */
  jobs: Counts[];
  /** A transaction that may do no DML. */
  readOnly?: true;
}

const KEY = {};
const fresh = (): Counts => ({ dmlStatements: 0, dmlRows: 0, queries: 0, queryRows: 0, queryLocatorRows: 0, soslQueries: 0, asyncCalls: 0, futureCalls: 0, publishImmediate: 0 });
const state = (ctx: NativeContext) => ctx.runState<LimitState>(KEY, () => ({ contexts: [fresh()], jobs: [] }));
const current = (ctx: NativeContext): Counts => {
  const s = state(ctx);
  return s.jobs.at(-1) ?? s.contexts.at(-1)!;
};
/** Whether the running code has a job's asynchronous limits. */
const inJob = (ctx: NativeContext) => {
  const job = state(ctx).jobs.at(-1);
  return !!job && !job.sync;
};

/** A call of a cacheable=true method: any DML statement is past a limit of none, an uncatchable LimitException (docs/explanation/design/preview.md, not recorded). */
export function forbidDml(ctx: NativeContext): void {
  state(ctx).readOnly = true;
}

/** The async job running now, or null in the test's own transaction: what else is per transaction (mixed DML) keys on. */
export function runningJob(ctx: NativeContext): object | null {
  return state(ctx).jobs.at(-1) ?? null;
}

const LIMIT_DML_STATEMENTS = 150;
const LIMIT_DML_ROWS = 10000;
const LIMIT_QUERIES = 100;
const LIMIT_QUERY_ROWS = 50000;
const LIMIT_QUERY_LOCATOR_ROWS = 10000;
const LIMIT_SOSL_QUERIES = 20;
const LIMIT_FUTURE_CALLS = 50;
const LIMIT_PUBLISH_IMMEDIATE = 150;

/** Test.startTest: limits start over. */
export function startTestLimits(ctx: NativeContext): void {
  const s = state(ctx);
  s.lastResult = undefined;
  s.contexts.push(fresh());
}
/** Test.stopTest: the method's counts return. */
export function stopTestLimits(ctx: NativeContext): void {
  const s = state(ctx);
  s.lastResult = undefined;
  if (s.contexts.length > 1) s.contexts.pop();
}

/** Runs an async job with limits of its own. */
export function inJobLimits<T>(ctx: NativeContext, run: () => T, sync = false): T {
  const s = state(ctx);
  s.jobs.push({ ...fresh(), sync });
  s.lastResult = undefined;
  try {
    return run();
  } finally {
    s.lastResult = undefined;
    s.jobs.pop();
  }
}

function exceeded(ctx: NativeContext, what: string, used: number, limit: number): never {
  // Only the first count past the limit, in a synchronous context, is recorded.
  if (used !== limit + 1 || inJob(ctx)) throw new NotImplementedError(`going over the ${what} limit (${used} of ${limit}) there`, ctx.loc);
  throw new ApexException('System.LimitException', `Too many ${what}: ${used}`);
}

/** A DML statement of `rows` records (0 for savepoints and rollbacks). An empty list is not a statement. */
export function countDml(ctx: NativeContext, rows: number, always = false): void {
  if (!rows && !always) return;
  const c = current(ctx);
  c.dmlStatements++;
  if (state(ctx).readOnly) throw new ApexException('System.LimitException', `Too many DML statements: ${c.dmlStatements}`);
  if (c.dmlStatements > LIMIT_DML_STATEMENTS) exceeded(ctx, 'DML statements', c.dmlStatements, LIMIT_DML_STATEMENTS);
  c.dmlRows += rows;
  if (c.dmlRows > LIMIT_DML_ROWS) exceeded(ctx, 'DML rows', c.dmlRows, LIMIT_DML_ROWS);
}

/** A publish of events that publish immediately: one publish DML, and no DML statement or row. An empty list is not a publish. */
export function countPublishImmediate(ctx: NativeContext, rows: number): void {
  if (!rows) return;
  const c = current(ctx);
  c.publishImmediate++;
  beyond(ctx, 'publish immediate DML', c.publishImmediate, LIMIT_PUBLISH_IMMEDIATE);
}

function beyond(ctx: NativeContext, what: string, used: number, limit: number): void {
  if (used > limit) throw new NotImplementedError(`going over the ${what} limit (${used} of ${limit})`, ctx.loc);
}

/** A SOSL search that ran. */
export function countSosl(ctx: NativeContext): void {
  const c = current(ctx);
  c.soslQueries++;
  beyond(ctx, 'SOSL queries', c.soslQueries, LIMIT_SOSL_QUERIES);
}

/** The async calls counted so far, as a function that counts them back to now. */
export function markAsyncCounts(ctx: NativeContext): () => void {
  const c = current(ctx);
  const { asyncCalls, futureCalls } = c;
  return () => Object.assign(c, { asyncCalls, futureCalls });
}

/** An async call: a @future call (`future`, also a future call) or a Queueable job. */
export function countAsyncCall(ctx: NativeContext, future: boolean): void {
  const c = current(ctx);
  c.asyncCalls++;
  beyond(ctx, 'async calls', c.asyncCalls, inJob(ctx) ? 51 : 200);
  if (!future) return;
  c.futureCalls++;
  beyond(ctx, 'future calls', c.futureCalls, LIMIT_FUTURE_CALLS);
}

/** A query that ran, and the rows it returned. */
export function countQuery(ctx: NativeContext, result: Value): void {
  state(ctx).lastResult = result;
  const c = current(ctx);
  c.queries++;
  if (c.queries > (inJob(ctx) ? 200 : LIMIT_QUERIES)) exceeded(ctx, 'SOQL queries', c.queries, inJob(ctx) ? 200 : LIMIT_QUERIES);
  c.queryRows += rowsOf(ctx, result);
  if (c.queryRows > LIMIT_QUERY_ROWS) throw new NotImplementedError(`going over the query rows limit (${c.queryRows} of ${LIMIT_QUERY_ROWS})`, ctx.loc);
}

/** Rows a query locator holds: counted as locator rows, in place of the query rows the query just added. */
function moveToLocator(ctx: NativeContext, result: Value, queryRowsBefore: number): void {
  const c = current(ctx);
  c.queryRows = queryRowsBefore;
  const rows = result === null || result === undefined || result.t !== 'Ref' ? 0 : (ctx.call(result, 'size', []) as { v: number }).v;
  c.queryLocatorRows += rows;
  if (c.queryLocatorRows > LIMIT_QUERY_LOCATOR_ROWS) throw new NotImplementedError(`going over the query locator rows limit (${c.queryLocatorRows} of ${LIMIT_QUERY_LOCATOR_ROWS})`, ctx.loc);
}

/** Runs the query of Database.getQueryLocator with a string: a query whose rows are locator rows. */
export function locatorQuery(ctx: NativeContext, run: () => Value): Value {
  const before = current(ctx).queryRows;
  const result = run();
  moveToLocator(ctx, result, before);
  return result;
}

/**
 * Database.getQueryLocator with a [SELECT] list, which has run as a query already. A list that is not the last query's result
 * (built by hand, or kept from an earlier query) has no recording: it makes a locator and counts nothing, as before.
 */
export function locatorOfResult(ctx: NativeContext, rows: Value | undefined): Value {
  const value = rows ?? null;
  const added = rows !== undefined && rows === state(ctx).lastResult ? rowsOf(ctx, rows) : 0;
  if (added === 0 || current(ctx).queryRows < added) return value;
  state(ctx).lastResult = undefined;
  moveToLocator(ctx, rows!, current(ctx).queryRows - added);
  return value;
}

/** The rows a query result counts: a list's records and their child records, 1 for COUNT(). */
function rowsOf(ctx: NativeContext, result: Value): number {
  if (result === null || result === undefined || result.t !== 'Ref') return 1;
  const aggregated = aggregateRowsOf(ctx, result);
  if (aggregated !== undefined) return aggregated;
  const size = (list: Value) => (ctx.call(list, 'size', []) as { v: number }).v;
  let rows = 0;
  const n = size(result);
  for (let i = 0; i < n; i++) {
    rows++;
    const row = ctx.call(result, 'get', [integer(i)]);
    const s = row?.t === 'Ref' ? sobjectOf(row.v) : undefined;
    for (const child of s?.children.values() ?? []) if (child.value?.t === 'Ref') rows += size(child.value);
  }
  return rows;
}

/** A query engine that counts the queries it runs. */
export const counting = <Q>(engine: (ctx: NativeContext, q: Q) => Value) => (ctx: NativeContext, q: Q): Value => {
  const result = engine(ctx, q);
  countQuery(ctx, result);
  return result;
};

const asyncLimit = (ctx: NativeContext, sync: number, async: number) => integer(inJob(ctx) ? async : sync);

/** Limits.get* for DML and SOQL. The names are the org's; Apex reads them in any case. */
export function defineLimits(r: Registry): void {
  r.defineClass('Limits', {
    namespace: 'System',
    statics: {
      getDmlStatements: { params: [], returns: 'Integer', impl: (ctx) => integer(current(ctx).dmlStatements) },
      getLimitDmlStatements: { params: [], returns: 'Integer', impl: () => integer(LIMIT_DML_STATEMENTS) },
      getDmlRows: { params: [], returns: 'Integer', impl: (ctx) => integer(current(ctx).dmlRows) },
      getLimitDmlRows: { params: [], returns: 'Integer', impl: () => integer(LIMIT_DML_ROWS) },
      getQueries: { params: [], returns: 'Integer', impl: (ctx) => integer(current(ctx).queries) },
      getLimitQueries: { params: [], returns: 'Integer', impl: (ctx) => asyncLimit(ctx, LIMIT_QUERIES, 200) },
      getQueryRows: { params: [], returns: 'Integer', impl: (ctx) => integer(current(ctx).queryRows) },
      getLimitQueryRows: { params: [], returns: 'Integer', impl: () => integer(LIMIT_QUERY_ROWS) },
      getQueryLocatorRows: { params: [], returns: 'Integer', impl: (ctx) => integer(current(ctx).queryLocatorRows) },
      getLimitQueryLocatorRows: { params: [], returns: 'Integer', impl: () => integer(LIMIT_QUERY_LOCATOR_ROWS) },
      getLimitAggregateQueries: { params: [], returns: 'Integer', impl: (ctx) => asyncLimit(ctx, 300, 600) },
      getPublishImmediateDML: { params: [], returns: 'Integer', impl: (ctx) => integer(current(ctx).publishImmediate) },
      getLimitPublishImmediateDML: { params: [], returns: 'Integer', impl: () => integer(LIMIT_PUBLISH_IMMEDIATE) },
      getSoslQueries: { params: [], returns: 'Integer', impl: (ctx) => integer(current(ctx).soslQueries) },
      getLimitSoslQueries: { params: [], returns: 'Integer', impl: () => integer(LIMIT_SOSL_QUERIES) },
      // Aggregate queries stay 0 whatever the query (case limits/016).
      getAggregateQueries: { params: [], returns: 'Integer', impl: () => integer(0) },
      getAsyncCalls: { params: [], returns: 'Integer', impl: (ctx) => integer(current(ctx).asyncCalls) },
      getLimitAsyncCalls: { params: [], returns: 'Integer', impl: (ctx) => asyncLimit(ctx, 200, 51) },
      getFutureCalls: { params: [], returns: 'Integer', impl: (ctx) => integer(current(ctx).futureCalls) },
      getLimitFutureCalls: { params: [], returns: 'Integer', impl: () => integer(LIMIT_FUTURE_CALLS) },
      // Mobile push calls and cursors are not modelled: nothing runs them, so they stay 0.
      getMobilePushApexCalls: { params: [], returns: 'Integer', impl: () => integer(0) },
      getLimitMobilePushApexCalls: { params: [], returns: 'Integer', impl: () => integer(10) },
      getApexCursors: { params: [], returns: 'Integer', impl: () => integer(0) },
      getLimitApexCursors: { params: [], returns: 'Integer', impl: () => integer(50) },
      getApexCursorRows: { params: [], returns: 'Integer', impl: () => integer(0) },
      getLimitApexCursorRows: { params: [], returns: 'Integer', impl: () => integer(50000000) },
      getFetchCallsOnApexCursor: { params: [], returns: 'Integer', impl: () => integer(0) },
      getLimitFetchCallsOnApexCursor: { params: [], returns: 'Integer', impl: () => integer(100) },
      getApexPaginationCursors: { params: [], returns: 'Integer', impl: () => integer(0) },
      getLimitApexPaginationCursors: { params: [], returns: 'Integer', impl: () => integer(50) },
      getApexPaginationCursorRows: { params: [], returns: 'Integer', impl: () => integer(0) },
      getLimitApexPaginationCursorRows: { params: [], returns: 'Integer', impl: () => integer(100000) },
      getLimitCpuTime: { params: [], returns: 'Integer', impl: (ctx) => asyncLimit(ctx, 10000, 60000) },
      getLimitHeapSize: { params: [], returns: 'Integer', impl: (ctx) => asyncLimit(ctx, 10000000, 25000000) },
      // Machine values (docs/explanation/design/principles.md): only the org's hardware counts them.
      getCpuTime: { params: [], returns: 'Integer', impl: () => integer(0) },
      getHeapSize: { params: [], returns: 'Integer', impl: () => integer(0) },
    },
  });
}
