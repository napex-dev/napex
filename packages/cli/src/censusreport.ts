// The gap census report of `napex test --census` (docs/explanation/design/tests.md): the Gaps the test methods ran past, ranked by the methods they block, with missing project data apart from the platform's Gaps.

import pc from 'picocolors';
import type { CensusHit } from '@napex/plugin-api';
import { featureOf, type ClassResult } from './testrun.ts';

/** What a Gap is: something the platform has that Napex lacks, or something the project did not give the run. */
export type CensusKind = 'platform' | 'project-data';

export interface CensusGap {
  feature: string;
  kind: CensusKind;
  /** Methods that met it. */
  methods: number;
  /** Methods for which it is the only Gap: what fixing it alone lets through. */
  only: number;
  /** Where it was met first, `file:line`. */
  example: string;
}

export interface CensusReport {
  /** Methods the run counted, and how many met at least one Gap. */
  methods: number;
  blocked: number;
  gaps: CensusGap[];
  projectData: CensusGap[];
  /** Classes that did not compile, so no method of them ran: the problem and how many classes it stopped. */
  compileErrors: { problem: string; classes: number }[];
}

/**
 * The Gaps that name data the project did not give the run (its schema, source, labels or settings) rather than a feature of the platform.
 * By the words the stdlib uses for them; a Gap that matches none is the platform's.
 */
const PROJECT_DATA = [
  /\bschema (lacks|carries no|has no)\b/i,
  /\bwhich the (standard )?schema lacks\b/i,
  /\bthe schema lacks\b/i,
  /\bin the project's source\b/i,
  /\bis not read in this run\b/i,
  /\bno value of the (label|setting)\b/i,
  /\bwhich the mirror lacks\b/i,
];

export const kindOf = (feature: string): CensusKind => (PROJECT_DATA.some((re) => re.test(feature)) ? 'project-data' : 'platform');

/** Every Gap of every method's census, ranked: most methods first, then the most that it alone blocks. */
export function censusReport(results: readonly ClassResult[]): CensusReport {
  const found = new Map<string, { kind: CensusKind; methods: number; only: number; example: string }>();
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
      const features = new Map<string, string>();
      for (const h of hits) if (!features.has(featureOf(h.feature))) features.set(featureOf(h.feature), h.at);
      if (!features.size) continue;
      blocked++;
      for (const [feature, at] of features) {
        const g = found.get(feature) ?? { kind: kindOf(feature), methods: 0, only: 0, example: at };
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

/** `file.cls:12` of a path. */
const placeOf = (at: string): string => at.replace(/^.*\//, '');

const row = (g: CensusGap): string => ` ${String(g.methods).padStart(5)} ${String(g.only).padStart(5)}  ${g.feature}  ${pc.dim(placeOf(g.example))}`;

/** The ranked lists as text: platform Gaps first, then the project's data, `top` of each. */
export function censusText(report: CensusReport, top = 25): string {
  const out = [` ${pc.bold('gap census')}  ${report.blocked} of ${report.methods} methods ran past a Gap; a method that did is never a pass`];
  const table = (title: string, gaps: CensusGap[]) => {
    out.push('', ` ${pc.bold(title)} ${pc.dim(`${gaps.length}, methods blocked / methods it alone blocks`)}`);
    if (!gaps.length) out.push(pc.dim('   none'));
    for (const g of gaps.slice(0, top)) out.push(row(g));
    if (gaps.length > top) out.push(pc.dim(`   ... ${gaps.length - top} more (--json lists them all)`));
  };
  table('platform Gaps', report.gaps);
  table('missing project data', report.projectData);
  if (report.compileErrors.length) {
    out.push('', ` ${pc.bold('classes that did not compile')} ${pc.dim(`${report.compileErrors.length}, classes stopped`)}`);
    for (const c of report.compileErrors.slice(0, top)) out.push(` ${String(c.classes).padStart(5)}        ${c.problem}`);
  }
  return out.join('\n');
}
