// The gap census collector (docs/explanation/design/tests.md): a run that records each Gap it meets and goes on with an assumed value. Its results are a report, never a verdict.

import type { GapKind, NotImplementedError, SourceLoc } from './errors.ts';

export type CensusHow = 'default' | 'skip-statement' | 'end-flow' | 'skip-batch' | 'skip-phase' | 'setting-false' | 'setting-as-is' | 'stop';

export interface CensusHit {
  feature: string;
  at: string;
  how: CensusHow;
  kind: GapKind;
  count: number;
}

export class CensusAbort extends Error {}

const LOOP_LIMIT = 2000;

const featureOf = (err: NotImplementedError): string => err.feature.replace(/^not implemented: /, '');

export class Census {
  private hits = new Map<string, CensusHit>();

  record(err: NotImplementedError, how: CensusHow, fallback?: SourceLoc): void {
    const loc = err.loc ?? fallback;
    const at = loc ? `${loc.file}:${loc.line}` : '?';
    const feature = featureOf(err);
    const key = `${feature}\u0000${at}`;
    const hit = this.hits.get(key);
    if (!hit) {
      this.hits.set(key, { feature, at, how, kind: err.kind, count: 1 });
      return;
    }
    if (++hit.count > LOOP_LIMIT) throw new CensusAbort(`census: '${feature}' repeated over ${LOOP_LIMIT} times`);
  }

  take(): CensusHit[] {
    const out = [...this.hits.values()];
    this.hits = new Map();
    return out;
  }
}
