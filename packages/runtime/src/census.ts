// A census run's method results (docs/explanation/design/tests.md): the Gaps a method ran past, and the verdict that no such method is a pass.

import type { CensusHit } from '@napex/plugin-api';
import type { TestMethodResult } from './index.ts';

type Result = Omit<TestMethodResult, 'name' | 'ms'>;

/**
 * A method that ran past a Gap went on with values the run assumed, so what it did proves nothing (docs/explanation/design/principles.md): it is a failure that names
 * the first Gap, whatever the run ended in, and carries every Gap it met. A method that met none is as it ended.
 */
export function withCensus(result: Result, hits: CensusHit[]): Result {
  const stopped = result.notImplemented ? [{ feature: result.notImplemented.replace(/^not implemented: /, ''), at: '(stopped)', how: 'stop' as const, count: 1 }] : [];
  const all = [...hits, ...stopped];
  if (!all.length) return result;
  return { ...result, outcome: 'Fail', notImplemented: result.notImplemented ?? `not implemented: ${hits[0]!.feature}`, census: all };
}
