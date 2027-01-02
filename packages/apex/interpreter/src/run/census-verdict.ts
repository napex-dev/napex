// A census run's method results (docs/explanation/design/tests.md): the Gaps a method ran past, and the verdict that no such method is a pass.

import type { CensusHit, GapKind, Leavable } from '@napex/apex-model';
import type { DebugLine } from './run.ts';

type Result = Omit<TestMethodResult, 'name' | 'ms'>;

export interface TestMethodResult {
  name: string;
  outcome: 'Pass' | 'Fail';
  message: string | null;
  stackTrace: string | null;
  notImplemented?: string;
  timedOut?: true;
  seeAllData?: true;
  ms?: number;
  debug?: DebugLine[];
  gapKind?: GapKind;
  census?: CensusHit[];
  peakHeap?: number;
  canLeaveOut?: Leavable;
  leftOut?: Leavable[];
}

export function withCensus(result: Result, hits: CensusHit[]): Result {
  const stopped = result.notImplemented ? [{ feature: result.notImplemented.replace(/^not implemented: /, ''), at: '(stopped)', how: 'stop' as const, kind: result.gapKind ?? 'platform', count: 1 }] : [];
  const all = [...hits, ...stopped];
  if (!all.length) return result;
  return { ...result, outcome: 'Fail', notImplemented: result.notImplemented ?? `not implemented: ${hits[0]!.feature}`, census: all };
}
