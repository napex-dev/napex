// What of a gap report is safe to share: counts, and the general form of each missing feature, which holds no name from the project.

import type { GapReport } from './gapscan.ts';

export interface ShareableGaps {
  classes: number;
  parseErrors: number;
  flows?: { startable: number; built: number };
  missing: { feature: string; count: number }[];
}

export function shareableGaps({ root, classes, parseErrors, gaps, missing, automations, flows }: GapReport): ShareableGaps {
  const counts = new Map<string, number>();
  const add = (feature: string, count = 1) => counts.set(feature, (counts.get(feature) ?? 0) + count);
  for (const { general, count } of [...gaps, ...missing]) add(general, count);
  for (const { general } of automations) add(general);
  const blocked = new Map(flows.blocked.flatMap((b) => b.flows).map(({ flow, steps }) => [flow, steps]));
  for (const { general } of [...blocked.values()].flat()) add(`flow: ${general}`);
  return {
    classes,
    parseErrors: parseErrors.length,
    ...(root === null && { flows: { startable: flows.startable, built: flows.built } }),
    missing: [...counts].map(([feature, count]) => ({ feature, count })).sort((a, b) => b.count - a.count || a.feature.localeCompare(b.feature)),
  };
}
