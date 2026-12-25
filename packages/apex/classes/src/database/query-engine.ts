// Inline SOQL and Database.query: the engine the runtime asks, which hands the querying part's rows back as a List.

import { defineNativeClasses, integer, ref, type NativeContext, type Query, type Value } from '@napex/apex-model';
import { countQuery } from '@napex/org/records';
import { orgRun, querierOf } from '../apex-host/index.ts';
import { query } from '@napex/org/querying';

function runQuery(ctx: NativeContext, q: Query): Value {
  const { type, rows, count, queryRows } = query(orgRun(ctx), querierOf(ctx), q);
  const result = count === undefined ? ctx.listOf(type, rows.map(ref)) : integer(count);
  countQuery(orgRun(ctx), queryRows, ctx.loc, result);
  return result;
}

export const queryEngineClasses = defineNativeClasses({
  name: 'apex-classes/soql',
  register(r) {
    r.defineQueryEngine(runQuery);
  },
});
