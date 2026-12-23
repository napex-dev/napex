// Order of execution, the choice of a save plan at the save entry: the plan of an object and kind from the platform layer, the standard plan for an object it does not know (docs/explanation/design/saves.md).

import { NotImplementedError, uncoveredOf, type NativeContext, type OrgSettings, type SObjectDescribe, type Value } from '@napex/plugin-api';
import { PLATFORM } from '../platform/index.ts';
import { impliesParent, sharedStandard, withImplicitParents, withOwnerShare } from '../platform/standard-share.ts';
import { STANDARD, guarded, resolve, type PlatformFamily, type SavePlan } from './save-plan.ts';
import type { Phase, RowKind } from './types.ts';

/** Whether a group of objects holds the named one: its describe is asked from the run. */
function holds(ctx: NativeContext, matches: (describe: SObjectDescribe) => boolean, object: string): boolean {
  const describe = ctx.sobject(object);
  return !!describe && matches(describe);
}

/** The plan an object's save of this kind runs. An object the layer does not know runs the standard plan; on one it knows, a kind with no plan is a Gap unless a recording shows the platform does nothing special. */
export function planFor(ctx: NativeContext, object: string, kind: RowKind, layer: readonly PlatformFamily[] = PLATFORM): SavePlan {
  const plan = ownPlanOf(ctx, object, kind, layer);
  // A standard object a project makes private has its share rows kept besides what its family does.
  const describe = ctx.sobject(object);
  if (!describe) return plan;
  const shared = sharedStandard(describe) ? withOwnerShare(plan, kind) : plan;
  // The owner of an Opportunity, Case or Contact of a Private Account reads the Account (case tests/Tst_StdImplicit).
  return impliesParent(ctx, describe) ? withImplicitParents(shared) : shared;
}

function ownPlanOf(ctx: NativeContext, object: string, kind: RowKind, layer: readonly PlatformFamily[]): SavePlan {
  const known = layer.flatMap((f) => f.objects).find((o) => (o.matches ? holds(ctx, o.matches, object) : o.object.toLowerCase() === object.toLowerCase()));
  if (!known) return STANDARD;
  const plan = known.plans[kind];
  if (!plan) throw new NotImplementedError(`a ${kind} of ${known.object} (the platform layer has no plan for it)`, ctx.loc);
  return 'plain' in plan ? STANDARD : plan;
}

/** The values the platform layer gives a new record of an object with defaults, by field: what the object's plan fills on a saved record too. None for an object the layer does not know. */
export function newDefaultsOf(ctx: NativeContext, object: string, layer: readonly PlatformFamily[] = PLATFORM): Readonly<Record<string, Value>> {
  const known = layer.flatMap((f) => f.objects).find((o) => (o.matches ? holds(ctx, o.matches, object) : o.object.toLowerCase() === object.toLowerCase()));
  return known?.newDefaults ?? {};
}

/** The phases a plan runs under the org's settings, and the settings as the phases read them. */
export function phasesOf(ctx: NativeContext, plan: SavePlan): { phases: Phase[]; settings: OrgSettings } {
  const settings = ctx.orgSettings();
  // A setting value no recording covers (a project asked for it): no save runs on a guess, whatever its plan reads.
  const [uncovered] = Object.entries(uncoveredOf(settings));
  if (uncovered) throw new NotImplementedError(`org setting ${uncovered[0]} = ${uncovered[1]} (no recording covers it)`, ctx.loc);
  return { phases: resolve(ctx, plan, settings), settings: guarded(ctx, settings) };
}

/** The phases an object's save of this kind runs under the org's settings, and the settings as the phases read them. */
export function phasesFor(ctx: NativeContext, object: string, kind: RowKind, layer?: readonly PlatformFamily[]): { phases: Phase[]; settings: OrgSettings } {
  return phasesOf(ctx, planFor(ctx, object, kind, layer));
}

/**
 * The plan the org saves a record of `object` by when `by` creates it. A created record with no plan, or whose plan names no
 * plan probe, is a Gap: no guess runs. `dml` says whether its recording shows the save counts as DML.
 */
export function createdPlanFor(ctx: NativeContext, by: string, object: string, kind: 'insert' | 'update', layer: readonly PlatformFamily[] = PLATFORM): { plan: SavePlan; dml: boolean } {
  const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();
  const known = layer.flatMap((f) => f.created ?? []).find((c) => same(c.object, object) && same(c.by, by));
  const plan = known?.plans[kind];
  if (!plan) throw new NotImplementedError(`a ${kind} of ${object} created by ${by} (the platform layer has no plan for it)`, ctx.loc);
  if (!plan.probeCase) throw new NotImplementedError(`a ${kind} of ${object} created by ${by} (its plan has no plan probe recording)`, ctx.loc);
  return { plan, dml: known!.dml === true };
}
