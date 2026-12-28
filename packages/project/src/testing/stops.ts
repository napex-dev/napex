// Why a test stopped before it could pass or fail: its project's setup, which the project's owner can fix, or a Gap, which Napex has to (docs/explanation/design/tests.md).

import type { GapKind } from '@napex/apex-model';

export type StoppedBy = 'setup' | 'gap';

export interface SetupProblem {
  problem: string;
  fix: string;
  classes: number;
  methods: number;
  stops: string[];
}

export const stoppedBy = (kind: GapKind = 'platform'): StoppedBy => (kind === 'project-data' ? 'setup' : 'gap');

export function featureOf(message: string): string {
  return message
    .replace(/\s*\((?:\/|[A-Za-z]:)[^()]*:\d+(?::\d+)?\)\s*$/, '')
    .replace(/^not implemented:\s*/i, '')
    .replace(/'[a-zA-Z0-9]{15}(?:[a-zA-Z0-9]{3})?'/g, "'<id>'")
    .trim();
}
