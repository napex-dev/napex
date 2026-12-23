// What `napex gaps` finds without running anything (docs/explanation/design/language.md): the unsupported syntax and the native members Napex lacks, ranked by the test classes near them.

import { gaps, namedBy, reachable, type Gap, type OpenedProject, type SourceUnit } from '@napex/project';
import { checkSource } from './check.ts';
import { isTestClass } from './testrun.ts';

/** A native member the source uses and Napex lacks. */
export interface MissingMemberGap extends Gap {
  /** The project's test classes whose own source holds a use of it or names a class that does: the ones most likely to stop at it. */
  direct: number;
  /** Those that can reach a use at all, by any path of names. In a connected project that is nearly every test class; 0 is code no test waits on. */
  reached: number;
}

export interface GapScan {
  /** The test class scanned from; null for the whole project. */
  root: string | null;
  classes: SourceUnit[];
  parseErrors: string[];
  /** Unsupported syntax. */
  gaps: Gap[];
  missing: MissingMemberGap[];
  /** Uses of native classes in the whole project, and those whose receiver's type the checker cannot tell: a member may be missing there too. */
  nativeUses: { total: number; unresolved: number };
}

/** Scans what the test class reaches, or the whole project without one. Reads only. */
export function scanGaps(project: OpenedProject, root?: string): GapScan {
  const classes = root ? reachable(project, root) : [...new Set<SourceUnit>([...project.classes.values(), ...project.triggers])];
  const { nativeUse } = checkSource(project);
  const inScope = new Set(classes.map((c) => c.file));
  const found = new Map<string, MissingMemberGap & { files: Set<string> }>();
  for (const { member, loc } of nativeUse.missing) {
    if (!inScope.has(loc.file)) continue;
    const key = member.toLowerCase();
    const gap = found.get(key) ?? { feature: member, count: 0, direct: 0, reached: 0, examples: [], files: new Set<string>() };
    gap.count++;
    gap.files.add(loc.file);
    if (gap.examples.length < 3) gap.examples.push(loc);
    found.set(key, gap);
  }
  if (found.size) {
    for (const test of testClassesOf(project)) {
      const direct = new Set(namedBy(project, test).map((u) => u.file));
      const reached = new Set(reachable(project, test).map((u) => u.file));
      for (const gap of found.values()) {
        const files = [...gap.files];
        if (files.some((f) => direct.has(f))) gap.direct++;
        if (files.some((f) => reached.has(f))) gap.reached++;
      }
    }
  }
  const missing = [...found.values()]
    .map(({ files: _, ...gap }) => gap)
    .sort((a, b) => b.direct - a.direct || b.reached - a.reached || b.count - a.count || a.feature.localeCompare(b.feature));
  return {
    root: root ?? null,
    classes,
    parseErrors: classes.flatMap((c) => c.parseError ?? []),
    gaps: gaps(classes),
    missing,
    nativeUses: { total: nativeUse.uses, unresolved: nativeUse.unresolved },
  };
}

/** The project's own test classes, as `test --all` runs them, by the key they are found under. */
function testClassesOf(project: OpenedProject): string[] {
  return [...project.classes].filter(([, c]) => !c.namespace && isTestClass(c.source)).map(([key]) => key);
}
