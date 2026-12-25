// Order of execution, the choice of a save plan at the save entry: the plan of an object and kind from the platform layer, the standard plan for an object it does not know (docs/explanation/design/saves.md).

import type { SaveHost, SchemaLookup } from '../save-host.ts';
import { NotImplementedError, uncoveredOf, type OrgSettings, type SObjectDescribe, type Value } from '@napex/apex-model';
import { PLATFORM } from '../objects/index.ts';
import { impliesParent, sharedStandard, withImplicitParents, withOwnerShare } from '../objects/standard-share.ts';
import { STANDARD, guarded, settingOf, type DifferenceTerms, type PlatformFamily, type SavePlan } from './save-plan.ts';
import { PHASES } from '../phases/index.ts';
import { standardPlan } from '../phases/names.ts';

function applies(host: SaveHost, settings: OrgSettings, d: DifferenceTerms): boolean {
  if (!d.when) return true;
  const value = settingOf(host, settings, d.when);
  if ((d.recorded ?? [true, false]).includes(value)) return value;
  const err = new NotImplementedError(`org setting ${d.when} = ${value} (no recording covers it)`, host.loc);
  if (!host.census) throw err;
  host.census.record(err, 'setting-as-is');
  return value;
}

export function resolve(host: SaveHost, plan: SavePlan, settings: OrgSettings): Step[] {
  let steps: Step[] = standardPlan.map((name) => ({ name, run: PHASES[name] }));
  for (const d of plan.differences) {
    if (!applies(host, settings, d)) continue;
    if (d.kind === 'without') steps = steps.filter((s) => !(d.names as readonly string[]).includes(s.name));
    else if (d.kind === 'only') steps = steps.filter((s) => (d.names as readonly string[]).includes(s.name));
    else {
      const at = steps.findIndex((s) => s.name === d.anchor);
      if (at < 0) throw new Error(`save plan: no phase ${d.anchor} to put a phase ${d.kind}`);
      steps.splice(d.kind === 'before' ? at : at + 1, 0, { name: `${d.kind} ${d.anchor}${d.phase.name && `: ${d.phase.name}`}`, run: d.phase });
    }
  }
  return steps;
}
import type { TriggerOp, Step } from './types.ts';

function holds(host: SchemaLookup, matches: (describe: SObjectDescribe) => boolean, object: string): boolean {
  const describe = host.sobject(object);
  return !!describe && matches(describe);
}

export function planFor(host: SaveHost, object: string, kind: TriggerOp, layer: readonly PlatformFamily[] = PLATFORM): SavePlan {
  const plan = ownPlanOf(host, object, kind, layer);
  const describe = host.sobject(object);
  if (!describe) return plan;
  const shared = sharedStandard(describe) ? withOwnerShare(plan, kind) : plan;
  return impliesParent(host, describe) ? withImplicitParents(shared) : shared;
}

function ownPlanOf(host: SaveHost, object: string, kind: TriggerOp, layer: readonly PlatformFamily[]): SavePlan {
  const known = layer.flatMap((f) => f.objects).find((o) => (o.matches ? holds(host, o.matches, object) : o.object.toLowerCase() === object.toLowerCase()));
  if (!known) return STANDARD;
  const plan = known.plans[kind];
  if (!plan) throw new NotImplementedError(`a ${kind} of ${known.object} (the platform layer has no plan for it)`, host.loc);
  return 'plain' in plan ? STANDARD : plan;
}

export function newDefaultsOf(host: SchemaLookup, object: string, layer: readonly PlatformFamily[] = PLATFORM): Readonly<Record<string, Value>> {
  const known = layer.flatMap((f) => f.objects).find((o) => (o.matches ? holds(host, o.matches, object) : o.object.toLowerCase() === object.toLowerCase()));
  return known?.newDefaults ?? {};
}

export function phasesOf(host: SaveHost, plan: SavePlan): { phases: Step[]; settings: OrgSettings } {
  const settings = host.orgSettings();
  const [uncovered] = Object.entries(uncoveredOf(settings));
  if (uncovered) throw new NotImplementedError(`org setting ${uncovered[0]} = ${uncovered[1]} (no recording covers it)`, host.loc);
  return { phases: resolve(host, plan, settings), settings: guarded(host, settings) };
}

export function phasesFor(host: SaveHost, object: string, kind: TriggerOp, layer?: readonly PlatformFamily[]): { phases: Step[]; settings: OrgSettings } {
  return phasesOf(host, planFor(host, object, kind, layer));
}

export function createdPlanFor(host: Pick<SaveHost, 'loc'>, by: string, object: string, kind: 'insert' | 'update', layer: readonly PlatformFamily[] = PLATFORM): { plan: SavePlan; dml: boolean } {
  const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();
  const known = layer.flatMap((f) => f.created ?? []).find((c) => same(c.object, object) && same(c.by, by));
  const plan = known?.plans[kind];
  if (!plan) throw new NotImplementedError(`a ${kind} of ${object} created by ${by} (the platform layer has no plan for it)`, host.loc);
  if (!plan.probeCase) throw new NotImplementedError(`a ${kind} of ${object} created by ${by} (its plan has no plan probe recording)`, host.loc);
  return { plan, dml: known!.dml === true };
}
