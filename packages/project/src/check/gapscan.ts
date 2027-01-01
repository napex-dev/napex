// What `napex gaps` finds without running anything (docs/explanation/design/language.md): the unsupported syntax, the native members Napex lacks, ranked by the test classes near them, and the automations and flows of the project a save or an event would stop at.

import { openProject, type OpenedProject, type ProjectFlags, type SourceUnit } from '../open/index.ts';
import { gaps, isTestClass, namedBy, reachable, type Gap } from '../run/index.ts';
import { checkSource } from './check-project.ts';
import { platformMembers } from './platform-members.ts';
import { findFlowGaps, type FlowGaps } from './flow-gaps.ts';

interface MissingMemberGap extends Gap {
  direct: number;
  reached: number;
}

export interface GapReport {
  warnings: string[];
  root: string | null;
  classes: number;
  namespaces: Record<string, number>;
  parseErrors: string[];
  gaps: Gap[];
  missing: MissingMemberGap[];
  automations: { feature: string; general: string }[];
  flows: FlowGaps;
  nativeUses: { total: number; unresolved: number };
}

export interface GapRequest {
  folder: string;
  flags?: ProjectFlags;
  root?: string;
}

export function findGaps({ folder, flags, root }: GapRequest): GapReport {
  const project = openProject(folder, flags);
  const classes = root ? reachable(project, root, { literals: true }) : [...new Set<SourceUnit>([...project.classes.values(), ...project.triggers])];
  const { nativeUse } = checkSource(project);
  const inScope = new Set(classes.map((c) => c.file));
  const found = new Map<string, MissingMemberGap & { files: Set<string> }>();
  const generalOf = platformMembers(project);
  for (const { loc, ...use } of nativeUse.missing) {
    if (!inScope.has(loc.file)) continue;
    const key = use.member.toLowerCase();
    const gap = found.get(key) ?? { feature: use.member, general: generalOf(use), count: 0, direct: 0, reached: 0, examples: [], files: new Set<string>() };
    gap.count++;
    gap.files.add(loc.file);
    if (gap.examples.length < 3) gap.examples.push(loc);
    found.set(key, gap);
  }
  if (found.size) {
    for (const test of testClassesOf(project)) {
      const direct = new Set(namedBy(project, test).map((u) => u.file));
      const reached = new Set(reachable(project, test, { literals: true }).map((u) => u.file));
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
  const namespaces: Record<string, number> = {};
  for (const c of classes) namespaces[c.namespace ?? 'org'] = (namespaces[c.namespace ?? 'org'] ?? 0) + 1;
  return {
    warnings: project.notes,
    root: root ?? null,
    classes: classes.length,
    namespaces,
    parseErrors: classes.flatMap((c) => c.parseError?.message ?? []),
    gaps: gaps(classes),
    missing,
    automations: root ? [] : project.unbuiltAutomations.map(({ text, general }) => ({ feature: text, general })),
    flows: findFlowGaps(root ? new Map() : project.flows),
    nativeUses: { total: nativeUse.uses, unresolved: nativeUse.unresolved },
  };
}

function testClassesOf(project: OpenedProject): string[] {
  return [...project.classes].filter(([, c]) => !c.namespace && isTestClass(c.source)).map(([key]) => key);
}
