// Governor limits: the counts Limits.get* report per limit context, and the LimitException that follows a limit (cases limits/*, tests/Tst_Limits).
import { ApexException, NotImplementedError, sobjectOf, type SourceLoc, type Value } from '@napex/apex-model';
import { ENTITY_DEFINITION, ENTITY_QUERY_MORE } from '../entity-definition.ts';
import type { Counts, OrgRun } from './run-state.ts';

const current = ({ limits }: OrgRun): Counts => limits.jobs.at(-1) ?? limits.contexts.at(-1)!;
const inJob = ({ limits }: OrgRun) => {
  const job = limits.jobs.at(-1);
  return !!job && !job.sync;
};

export const forbidDml = ({ limits }: OrgRun): void => void (limits.readOnly = true);

export const runningJob = ({ limits }: OrgRun): object | null => limits.jobs.at(-1) ?? null;

const LIMIT_DML_STATEMENTS = 150;
const LIMIT_DML_ROWS = 10000;
const LIMIT_QUERIES = 100;
const LIMIT_QUERY_ROWS = 50000;
const LIMIT_QUERY_LOCATOR_ROWS = 10000;
const LIMIT_SOSL_QUERIES = 20;
const LIMIT_FUTURE_CALLS = 50;
const LIMIT_PUBLISH_IMMEDIATE = 150;
const LIMIT_CURSORS = 50;
const LIMIT_CURSOR_ROWS = 50000000;
const LIMIT_CURSOR_FETCHES = 100;
const LIMIT_PAGINATION_CURSORS = 50;
const LIMIT_PAGINATION_CURSOR_ROWS = 100000;
const SECOND_ASYNC_CALL = 2;

function exceeded(run: OrgRun, what: string, used: number, limit: number, loc: SourceLoc): never {
  if (used !== limit + 1 || inJob(run)) throw new NotImplementedError(`going over the ${what} limit (${used} of ${limit}) there`, loc);
  throw new ApexException('System.LimitException', `Too many ${what}: ${used}`);
}

export function countDml(run: OrgRun, rows: number, loc: SourceLoc, always = false): void {
  if (!rows && !always) return;
  const c = current(run);
  c.dmlStatements++;
  if (run.limits.readOnly) throw new NotImplementedError('DML in a cacheable=true method', loc);
  if (c.dmlStatements > LIMIT_DML_STATEMENTS) exceeded(run, 'DML statements', c.dmlStatements, LIMIT_DML_STATEMENTS, loc);
  countDmlRows(run, rows, loc);
}

export function countDmlRows(run: OrgRun, rows: number, loc: SourceLoc): void {
  const c = current(run);
  c.dmlRows += rows;
  if (c.dmlRows > LIMIT_DML_ROWS) exceeded(run, 'DML rows', c.dmlRows, LIMIT_DML_ROWS, loc);
}

export function countPublishImmediate(run: OrgRun, rows: number, loc: SourceLoc): void {
  if (!rows) return;
  const c = current(run);
  c.publishImmediate++;
  beyond('publish immediate DML', c.publishImmediate, LIMIT_PUBLISH_IMMEDIATE, loc);
}

function beyond(what: string, used: number, limit: number, loc: SourceLoc): void {
  if (used > limit) throw new NotImplementedError(`going over the ${what} limit (${used} of ${limit})`, loc);
}

export function countSosl(run: OrgRun, loc: SourceLoc): void {
  const c = current(run);
  c.soslQueries++;
  beyond('SOSL queries', c.soslQueries, LIMIT_SOSL_QUERIES, loc);
}

export function countAsyncCall(run: OrgRun, future: boolean, loc: SourceLoc): void {
  const c = current(run);
  c.asyncCalls++;
  const maximum = maximumOf(run, 'asyncCalls');
  if (c.asyncCalls > (maximum === 1 ? SECOND_ASYNC_CALL : maximum)) throw new NotImplementedError(`going over the async calls limit (${c.asyncCalls} of ${maximum})`, loc);
  if (!future) return;
  c.futureCalls++;
  if (run.jobs.current?.inFinalizer && c.futureCalls > 1) throw new ApexException('System.LimitException', `Too many future calls: ${c.futureCalls}`);
  beyond('future calls', c.futureCalls, LIMIT_FUTURE_CALLS, loc);
}

export function uncountedQuery({ limits }: OrgRun, run: () => Value): Value {
  limits.uncounted = true;
  try {
    return run();
  } finally {
    delete limits.uncounted;
  }
}

export function countCursor(run: OrgRun, rows: number, paginated: boolean, loc: SourceLoc): void {
  const c = current(run);
  const [made, held] = paginated ? (['paginationCursors', 'paginationCursorRows'] as const) : (['cursors', 'cursorRows'] as const);
  c[made]++;
  c[held] += rows;
  beyond(paginated ? 'pagination cursors' : 'Apex cursors', c[made], paginated ? LIMIT_PAGINATION_CURSORS : LIMIT_CURSORS, loc);
  beyond(paginated ? 'pagination cursor rows' : 'Apex cursor rows', c[held], paginated ? LIMIT_PAGINATION_CURSOR_ROWS : LIMIT_CURSOR_ROWS, loc);
}

export function countCursorFetch(run: OrgRun, rows: Value, loc: SourceLoc, atLeast = 0): void {
  const c = current(run);
  c.cursorFetches++;
  beyond('fetch calls on Apex cursors', c.cursorFetches, LIMIT_CURSOR_FETCHES, loc);
  countQuery(run, Math.max(rowsOf(run, rows), atLeast), loc, rows);
}

export function countQuery(run: OrgRun, rows: number, loc: SourceLoc, result?: Value, rowsOnly = false): void {
  if (run.limits.uncounted) return;
  run.limits.lastResult = result === undefined ? undefined : { result, rows };
  const c = current(run);
  if (!rowsOnly) c.queries++;
  if (c.queries > (inJob(run) ? 200 : LIMIT_QUERIES)) exceeded(run, 'SOQL queries', c.queries, inJob(run) ? 200 : LIMIT_QUERIES, loc);
  countQueryRows(run, rows, loc);
}

export function countQueryRows(run: OrgRun, rows: number, loc: SourceLoc): void {
  const c = current(run);
  c.queryRows += rows;
  if (c.queryRows > LIMIT_QUERY_ROWS) throw new NotImplementedError(`going over the query rows limit (${c.queryRows} of ${LIMIT_QUERY_ROWS})`, loc);
}

function moveToLocator(run: OrgRun, result: Value, queryRowsBefore: number, loc: SourceLoc): void {
  const c = current(run);
  c.queryRows = queryRowsBefore;
  const rows = result === null || result === undefined || result.t !== 'Ref' ? 0 : run.host.sizeOf(result);
  c.queryLocatorRows += rows;
  if (c.queryLocatorRows > LIMIT_QUERY_LOCATOR_ROWS) throw new NotImplementedError(`going over the query locator rows limit (${c.queryLocatorRows} of ${LIMIT_QUERY_LOCATOR_ROWS})`, loc);
}

const holdsEntities = (result: Value): boolean => result?.t === 'Ref' && result.v.type.args[0]?.name === ENTITY_DEFINITION;

export function locatorQuery(run: OrgRun, query: () => Value, isLimited: (rows: Value) => boolean, loc: SourceLoc): Value {
  const before = current(run).queryRows;
  const result = query();
  if (holdsEntities(result)) {
    if (isLimited(result)) throw new NotImplementedError('a query locator of EntityDefinition with LIMIT', loc);
    throw new ApexException('System.QueryException', ENTITY_QUERY_MORE);
  }
  moveToLocator(run, result, before, loc);
  return result;
}

export function locatorOfResult(run: OrgRun, rows: Value | undefined, loc: SourceLoc): Value {
  const value = rows ?? null;
  if (holdsEntities(value)) throw new NotImplementedError('a query locator of EntityDefinition from a query in brackets', loc);
  const last = run.limits.lastResult;
  const added = rows !== undefined && rows === last?.result ? last.rows : 0;
  if (added === 0 || current(run).queryRows < added) return value;
  run.limits.lastResult = undefined;
  moveToLocator(run, rows!, current(run).queryRows - added, loc);
  return value;
}

function rowsOf({ host }: OrgRun, result: Value): number {
  if (result === null || result === undefined || result.t !== 'Ref') return 1;
  let rows = 0;
  const n = host.sizeOf(result);
  for (let i = 0; i < n; i++) {
    rows++;
    const row = host.itemAt(result, i);
    const s = row?.t === 'Ref' ? sobjectOf(row.v) : undefined;
    for (const child of s?.children.values() ?? []) if (child.value?.t === 'Ref') rows += host.sizeOf(child.value);
  }
  return rows;
}

export type Counter = Exclude<keyof Counts, 'sync'>;

const MAXIMUM = {
  dmlStatements: LIMIT_DML_STATEMENTS,
  dmlRows: LIMIT_DML_ROWS,
  queries: [LIMIT_QUERIES, 200],
  queryRows: LIMIT_QUERY_ROWS,
  queryLocatorRows: LIMIT_QUERY_LOCATOR_ROWS,
  aggregateQueries: [300, 600],
  publishImmediate: LIMIT_PUBLISH_IMMEDIATE,
  soslQueries: LIMIT_SOSL_QUERIES,
  asyncCalls: [200, 51],
  futureCalls: LIMIT_FUTURE_CALLS,
  mobilePushCalls: 10,
  cursors: LIMIT_CURSORS,
  cursorRows: LIMIT_CURSOR_ROWS,
  cursorFetches: LIMIT_CURSOR_FETCHES,
  paginationCursors: LIMIT_PAGINATION_CURSORS,
  paginationCursorRows: LIMIT_PAGINATION_CURSOR_ROWS,
  cpuTime: [10000, 60000],
  heapSize: [10000000, 25000000],
} as const;

export const countOf = (run: OrgRun, counter: Counter): number => current(run)[counter];

export function maximumOf(run: OrgRun, limit: keyof typeof MAXIMUM): number {
  const ownTransaction = run.jobs.current?.inFinalizer ? 1 : run.jobs.running === 'batch' && inJob(run) ? 0 : undefined;
  if (limit === 'asyncCalls' && ownTransaction !== undefined) return 1;
  if (limit === 'futureCalls' && ownTransaction !== undefined) return ownTransaction;
  const maximum = MAXIMUM[limit];
  return typeof maximum === 'number' ? maximum : maximum[inJob(run) ? 1 : 0];
}

const MACHINE_READS = 100_000;

export function machineValue(org: OrgRun, method: string): number {
  org.limits.machineReads = (org.limits.machineReads ?? 0) + 1;
  if (org.limits.machineReads > MACHINE_READS) throw new NotImplementedError(`code that waits for Limits.${method}() to grow`);
  return 0;
}
