// Inline SOQL and Database.query: the engine the runtime asks, which hands the querying part's rows back as a List, and the batches of a for loop over them.

import { ApexException, defineNativeClasses, integer, ref, sobjectOf, type ApexObject, type ApexType, type LoopBatches, type LoopedRows, type NativeContext, type Query, type Value } from '@napex/apex-model';
import { countQuery } from '@napex/org/records';
import { orgRun, querierOf } from '../apex-host/index.ts';
import { query, queryBatches, type Batches, type LoopedQuery } from '@napex/org/querying';

const queried = new WeakMap<ApexObject, LoopedQuery>();

export const isLimited = (rows: Value): boolean => rows?.t === 'Ref' && queried.get(rows.v)?.query.limit !== undefined;

function runQuery(ctx: NativeContext, q: Query): Value {
  const [run, querier] = [orgRun(ctx), querierOf(ctx)];
  const answer = query(run, querier, q);
  const { type, rows, count, queryRows, rowsOnly } = answer;
  const result = count === undefined ? ctx.listOf(type, rows.map(ref)) : integer(count);
  countQuery(run, queryRows, ctx.loc, result, rowsOnly);
  if (result?.t === 'Ref') queried.set(result.v, { run, querier, query: q, answer });
  return result;
}

function objectNamed(ctx: NativeContext, name: string): string | undefined {
  const bare = name.replace(/^(system|schema)\./i, '');
  return bare.toLowerCase() === 'aggregateresult' ? 'AggregateResult' : ctx.sobject(bare)?.name;
}

const isList = (type: ApexType): boolean => type.name.toLowerCase() === 'list';

function refuseVariable(ctx: NativeContext, held: string, variable: ApexType): void {
  const wanted = isList(variable) ? variable.args[0]!.name : variable.name;
  const [from, to] = [objectNamed(ctx, held), objectNamed(ctx, wanted)];
  if (!from || !to || from === to) return;
  const e = new ApexException('System.QueryException', `Dynamic query yields incompatible SObject type ${from} for loop variable of type ${isList(variable) ? `List<${to}>` : to}`);
  e.uncatchable = true;
  throw e;
}

const isRecord = (v: Value): boolean => v?.t === 'Ref' && sobjectOf(v.v) !== undefined;

function* inTurn(first: Value | undefined, later: Batches, listed: (rows: readonly ApexObject[]) => Value): Generator<Value> {
  if (first === undefined) return;
  yield first;
  for (let rows = later(); rows.length; rows = later()) yield listed(rows);
}

function* oneAhead(batches: Generator<Value>): Generator<Value> {
  let held = batches.next();
  while (!held.done) {
    const next = batches.next();
    yield held.value;
    held = next;
  }
}

function loopOver(ctx: NativeContext, rows: Value, { source, dynamic, later }: LoopedRows, variable: ApexType): LoopBatches | undefined {
  const items = ctx.items(rows);
  if (rows?.t !== 'Ref' || !items) return undefined;
  const held = rows.v.type.args[0] ?? { name: 'SObject', args: [] };
  const inLists = isList(variable);
  const listed = (batch: readonly ApexObject[]) => ctx.listOf(held, batch.map(ref));
  const looped = source === 'query' ? queried.get(rows.v) : undefined;
  if (dynamic && (looped || source === 'children') && (inLists || items.length)) refuseVariable(ctx, held.name, variable);
  const batched = (first: Value | undefined, more: Batches) => (inLists ? oneAhead(inTurn(first, more, listed)) : inTurn(first, more, listed));
  if (looped) {
    const { first, rest } = queryBatches(looped, inLists);
    return batched(listed(first), rest);
  }
  if (source === 'query' || (!later && !(inLists && items.every(isRecord)))) return undefined;
  return batched(items.length ? ctx.listOf(held, items) : undefined, later ? later.batches() : () => []);
}

export const queryEngineClasses = defineNativeClasses({
  name: 'apex-classes/soql',
  register(r) {
    r.defineQueryEngine(runQuery);
    r.defineQueryLoop(loopOver);
  },
});
