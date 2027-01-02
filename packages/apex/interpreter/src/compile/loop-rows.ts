// Compiling what a for loop goes over: a query written in the loop, Database.query and the child rows of a record come in batches, anything else as one collection (cases soql/501-513).

import type * as A from '@napex/apex-parser';
import { ApexException, IncompleteChildren, NotImplementedError, type LoopBatches, type LoopedRows, type Value } from '@napex/apex-model';
import type { Build, Frame } from '../program/scope.ts';
import type { Run } from '../run/run.ts';
import { compileExpr } from './compile.ts';

export interface Looped {
  rows: Value;
  batches?: LoopBatches;
}

const isDatabase = (e: A.Expr | null): boolean =>
  (e?.kind === 'Name' && e.name.toLowerCase() === 'database') || (e?.kind === 'Dot' && e.name.toLowerCase() === 'database' && e.target.kind === 'Name' && e.target.name.toLowerCase() === 'system');

function loopedRows(e: A.Expr): LoopedRows | undefined {
  if (e.kind === 'Soql') return { source: 'query', dynamic: false };
  if (e.kind === 'Dot') return { source: 'children', dynamic: false };
  if (e.kind !== 'Call') return undefined;
  if (e.name.toLowerCase() === 'getsobjects') return { source: 'children', dynamic: true };
  return e.name.toLowerCase() === 'query' && isDatabase(e.target) ? { source: 'query', dynamic: true } : undefined;
}

export function rowsCode(b: Build, s: A.ForEachStmt): (rt: Run, f: Frame) => Looped {
  const code = compileExpr(b, s.iterable);
  const from = loopedRows(s.iterable);
  if (!from) return (rt, f) => ({ rows: code(rt, f) });
  const inBatches = (rt: Run, rows: Value, later?: LoopedRows['later']): Looped => {
    rt.at(s.loc);
    return { rows, batches: rows === null ? undefined : rt.program.natives.queryLoop?.(rt.context(s.loc), rows, later ? { ...from, later } : from, s.type) };
  };
  return (rt, f) => {
    let rows: Value;
    try {
      rows = code(rt, f);
    } catch (e) {
      if (from.source === 'query' && e instanceof NotImplementedError && e.inQueryLoop) throw e.inQueryLoop;
      if (from.dynamic && e instanceof ApexException && e.caughtInQueryLoop) throw new ApexException('System.QueryException', e.message, e.loc);
      if (!(e instanceof IncompleteChildren) || e.readAt !== s.iterable.loc || !e.later) throw e;
      return inBatches(rt, e.atHand, e.later);
    }
    return inBatches(rt, rows);
  };
}
