// The gap census report of `napex test --census` (docs/explanation/design/tests.md): the Gaps the test methods ran past, ranked by the methods they block, with missing project data apart from the platform's Gaps.

import type { CensusHit, GapKind } from '@napex/apex-model';
import type { ClassResult } from './results.ts';
import { featureOf } from './stops.ts';

export interface CensusGap {
  feature: string;
  kind: GapKind;
  methods: number;
  only: number;
  example: string;
}

export interface CensusReport {
  methods: number;
  blocked: number;
  gaps: CensusGap[];
  projectData: CensusGap[];
  compileErrors: { problem: string; classes: number }[];
}

export function censusReport(results: readonly ClassResult[]): CensusReport {
  const found = new Map<string, { kind: GapKind; methods: number; only: number; example: string }>();
  let methods = 0;
  let blocked = 0;
  const compile = new Map<string, number>();
  for (const r of results) {
    if (r.status === 'compile-error') {
      const problem = featureOf(r.compileProblem ?? '');
      compile.set(problem, (compile.get(problem) ?? 0) + 1);
    }
    for (const m of r.methods) {
      methods++;
      const hits: CensusHit[] = m.census ?? [];
      const features = new Map<string, CensusHit>();
      for (const h of hits) if (!features.has(featureOf(h.feature))) features.set(featureOf(h.feature), h);
      if (!features.size) continue;
      blocked++;
      for (const [feature, { at, kind }] of features) {
        const g = found.get(feature) ?? { kind, methods: 0, only: 0, example: at };
        g.methods++;
        if (features.size === 1) g.only++;
        found.set(feature, g);
      }
    }
  }
  const ranked = [...found.entries()]
    .map(([feature, g]): CensusGap => ({ feature, ...g }))
    .sort((a, b) => b.methods - a.methods || b.only - a.only || a.feature.localeCompare(b.feature));
  const compileErrors = [...compile.entries()].map(([problem, classes]) => ({ problem, classes })).sort((a, b) => b.classes - a.classes || a.problem.localeCompare(b.problem));
  return { methods, blocked, gaps: ranked.filter((g) => g.kind === 'platform'), projectData: ranked.filter((g) => g.kind === 'project-data'), compileErrors };
}
