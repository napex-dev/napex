// The gap census collector (docs/explanation/design/tests.md): a run that records each Gap it meets and goes on with an assumed value. Its results are a report, never a verdict.

import type { NotImplementedError, SourceLoc } from './errors.ts';

/** How the run went on past a Gap. */
export type CensusHow = 'default' | 'skip-statement' | 'end-flow' | 'skip-batch' | 'skip-phase' | 'setting-false' | 'setting-as-is' | 'stop';

/** One Gap a method met: what is missing, where, how the run went on, and how often (a loop meets it again). */
export interface CensusHit {
  feature: string;
  at: string;
  how: CensusHow;
  count: number;
}

/**
 * Thrown when one Gap repeats so often that the assumed value has probably made a loop endless. Not a NotImplementedError,
 * so no census catch site takes it; the test entry ends the method with it.
 */
export class CensusAbort extends Error {}

const LOOP_LIMIT = 2000;

/** The feature without the "not implemented: " prefix and the location suffix the interpreter appends. */
const featureOf = (err: NotImplementedError): string => err.feature.replace(/^not implemented: /, '');

/**
 * Collects the Gaps of one method at a time. One instance belongs to one runtime and reaches the catch sites through the
 * interpreter and `NativeContext.census`; a run without a census has none, so a Gap stops it as ever.
 */
export class Census {
  private hits = new Map<string, CensusHit>();

  /** Records a Gap the run goes on past. `fallback` places a Gap that carries no location of its own. */
  record(err: NotImplementedError, how: CensusHow, fallback?: SourceLoc): void {
    const loc = err.loc ?? fallback;
    const at = loc ? `${loc.file}:${loc.line}` : '?';
    const feature = featureOf(err);
    const key = `${feature}\u0000${at}`;
    const hit = this.hits.get(key);
    if (!hit) {
      this.hits.set(key, { feature, at, how, count: 1 });
      return;
    }
    if (++hit.count > LOOP_LIMIT) throw new CensusAbort(`census: '${feature}' repeated over ${LOOP_LIMIT} times`);
  }

  /** The hits of the method that ran, in the order met; the next method starts empty. */
  take(): CensusHit[] {
    const out = [...this.hits.values()];
    this.hits = new Map();
    return out;
  }
}
