// Gaps: the Apex constructs the parser does not support yet, counted over the classes a run reaches.

import type { Loc, Unsupported } from '@napex/parser';
import type { SourceUnit } from './sources.ts';

export interface Gap {
  feature: string;
  count: number;
  examples: Loc[];
}

/** Every unsupported construct in the given classes and triggers, most frequent first. */
export function gaps(classes: SourceUnit[]): Gap[] {
  const byFeature = new Map<string, Gap>();
  const add = (u: Unsupported) => {
    const g = byFeature.get(u.feature) ?? { feature: u.feature, count: 0, examples: [] };
    g.count++;
    if (g.examples.length < 3) g.examples.push(u.loc);
    byFeature.set(u.feature, g);
  };
  const visit = (node: unknown): void => {
    if (Array.isArray(node)) node.forEach(visit);
    else if (node && typeof node === 'object') {
      const n = node as { kind?: string };
      if (n.kind === 'Unsupported') add(node as Unsupported);
      else for (const [k, v] of Object.entries(node)) if (k !== 'loc') visit(v);
    }
  };
  for (const c of classes) visit(c.decl);
  return [...byFeature.values()].sort((a, b) => b.count - a.count);
}
