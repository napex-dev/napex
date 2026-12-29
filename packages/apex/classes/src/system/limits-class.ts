// Limits.get*: each count and maximum of the running limit context (cases limits/*, tests/Tst_Limits).

import { integer, type NativeMethod, type Registry } from '@napex/apex-model';
import { orgRun } from '../apex-host/index.ts';
import { countOf, machineValue, maximumOf, type Counter } from '@napex/org/records';

const COUNTED: Record<string, Counter> = {
  DmlStatements: 'dmlStatements',
  DmlRows: 'dmlRows',
  Queries: 'queries',
  QueryRows: 'queryRows',
  QueryLocatorRows: 'queryLocatorRows',
  PublishImmediateDML: 'publishImmediate',
  SoslQueries: 'soslQueries',
  AsyncCalls: 'asyncCalls',
  FutureCalls: 'futureCalls',
  ApexCursors: 'cursors',
  ApexCursorRows: 'cursorRows',
  FetchCallsOnApexCursor: 'cursorFetches',
  ApexPaginationCursors: 'paginationCursors',
  ApexPaginationCursorRows: 'paginationCursorRows',
};

const LIMITED: Record<string, Parameters<typeof maximumOf>[1]> = {
  ...COUNTED,
  AggregateQueries: 'aggregateQueries',
  MobilePushApexCalls: 'mobilePushCalls',
  CpuTime: 'cpuTime',
  HeapSize: 'heapSize',
};

const answer = (impl: NativeMethod['impl']): NativeMethod => ({ params: [], returns: 'Integer', impl });

export function defineLimits(r: Registry): void {
  const statics: Record<string, NativeMethod> = {};
  for (const [name, counter] of Object.entries(COUNTED)) statics[`get${name}`] = answer((ctx) => integer(countOf(orgRun(ctx), counter)));
  for (const [name, limit] of Object.entries(LIMITED)) statics[`getLimit${name}`] = answer((ctx) => integer(maximumOf(orgRun(ctx), limit)));
  for (const name of ['AggregateQueries', 'MobilePushApexCalls', 'DatabaseTime', 'LimitDatabaseTime']) statics[`get${name}`] = answer(() => integer(0));
  statics.getCpuTime = answer((ctx) => integer(machineValue(orgRun(ctx), 'getCpuTime')));
  statics.getHeapSize = answer((ctx) => integer(ctx.heapSize() ?? machineValue(orgRun(ctx), 'getHeapSize')));
  r.defineHeapLimit((ctx) => maximumOf(orgRun(ctx), 'heapSize'));
  r.defineClass('Limits', { namespace: 'System', statics });
}
