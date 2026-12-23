// Order of execution, the save plan value: the standard plan and its differences (a phase added before or after a named phase, phases left out, only some kept), each naming the org setting it needs and the fields it touches (docs/explanation/design/saves.md).

import { NotImplementedError, type NativeContext, type OrgSetting, type OrgSettings, type SObjectDescribe, type Value } from '@napex/plugin-api';
import { PHASES, standardPlan, type PhaseName } from './plan.ts';
import type { Phase, RowKind } from './types.ts';

/** What a difference declares besides what it does. */
export interface DifferenceTerms {
  /** The org setting the difference needs: with the setting off it is not applied (an org without Person Accounts runs the standard plan for Account). Without one it always applies. */
  when?: OrgSetting;
  /** The setting values a recording covers; a value outside the list is a Gap. Both, unless the plan says otherwise. */
  recorded?: readonly boolean[];
  /** The fields of the object the difference reads or writes: a test checks each is in the mirror of every org variant the difference applies under. */
  touches: readonly string[];
}

/** One named difference from the standard plan. */
export type Difference = DifferenceTerms &
  (
    | { kind: 'before' | 'after'; anchor: PhaseName; phase: Phase }
    | { kind: 'without'; names: readonly PhaseName[] }
    | { kind: 'only'; names: readonly PhaseName[] }
  );

/** A plan: the standard plan and the differences applied to it in the order they were written. A plan is per object and verb, never per row. */
export class SavePlan {
  readonly differences: readonly Difference[];

  /** The plan probe case that pinned the plan: a repository test lists the plans whose probe predates a phase of the standard plan. */
  readonly probeCase?: string;

  constructor(differences: readonly Difference[] = [], probeCase?: string) {
    this.differences = differences;
    if (probeCase !== undefined) this.probeCase = probeCase;
  }

  /** The same plan, pinned by the named plan probe case (its id in the cases folder, e.g. `dml/150-plan-probe-person-contact.apex`). */
  pinnedBy(probeCase: string): SavePlan {
    return new SavePlan(this.differences, probeCase);
  }

  /** The same plan with a phase that runs just before the named one. */
  before(anchor: PhaseName, phase: Phase, terms: DifferenceTerms): SavePlan {
    return new SavePlan([...this.differences, { kind: 'before', anchor, phase, ...terms }], this.probeCase);
  }

  /** The same plan with a phase that runs just after the named one. */
  after(anchor: PhaseName, phase: Phase, terms: DifferenceTerms): SavePlan {
    return new SavePlan([...this.differences, { kind: 'after', anchor, phase, ...terms }], this.probeCase);
  }

  /** The same plan with the named phases left out. */
  without(names: readonly PhaseName[], terms: DifferenceTerms): SavePlan {
    return new SavePlan([...this.differences, { kind: 'without', names, ...terms }], this.probeCase);
  }

  /** The same plan with only the named phases kept, in their order. */
  only(names: readonly PhaseName[], terms: DifferenceTerms): SavePlan {
    return new SavePlan([...this.differences, { kind: 'only', names, ...terms }], this.probeCase);
  }
}

/** The standard plan as a value: what every object without platform behaviour runs, and what a plan starts from. */
export const STANDARD = new SavePlan();

/** A verb on an object the platform layer knows where a recording shows the platform does nothing special: it runs the standard plan, and names the case that shows it. */
export interface PlainVerb {
  plain: string;
}

/** The plans of one object the platform layer knows, by the kind of save. A kind left out is a Gap. */
export interface ObjectPlans {
  /** The object's API name; for a group of objects (every hierarchy custom setting) a label for the group. */
  object: string;
  /** Set for a group: the objects whose describe it holds for. Without it the plans are for the object by name. */
  matches?: (describe: SObjectDescribe) => boolean;
  /** The values a new record of the object holds with defaults (`newSObject(null, true)`), by field. The plan's fill phase gives a saved record the same value: one constant serves both. */
  newDefaults?: Readonly<Record<string, Value>>;
  plans: Partial<Record<RowKind, SavePlan | PlainVerb>>;
}

/**
 * The plans of one kind of record the platform creates, keyed by what creates it (`by`): the org saves the same object differently by origin.
 * A phase saves such records with `at.saveCreated(by, object, kind, records)`.
 */
export interface CreatedPlans {
  /** The created object's API name. */
  object: string;
  /** What creates it: the object whose plan makes the record (`ContentVersion`). */
  by: string;
  /** A plan names its plan probe (`.pinnedBy`): a created record whose plan has none is a Gap. A kind left out is a Gap. */
  plans: Partial<Record<'insert' | 'update', SavePlan>>;
  /** Whether the recording shows the created save counts as a DML statement (and its rows): off unless it does. */
  dml?: boolean;
}

/**
 * A field of a parent the platform keeps as a roll-up of its children, though the describe does not call it one (`Opportunity.Amount` of its
 * line items). The parent save (docs/explanation/design/saves.md) saves the parent when a child moves it, with the field set to the folded value.
 */
export interface PlatformRollup {
  /** The parent object and the field that holds the roll-up. */
  parent: string;
  field: string;
  /** The child object, its lookup to the parent, and the child field that is folded. */
  child: string;
  lookup: string;
  summarized: string;
  op: 'sum';
  /** The plan probe case that pinned it. */
  probeCase: string;
}

/** The plans of one object family: one module of the platform layer exports one. */
export interface PlatformFamily {
  family: string;
  objects: readonly ObjectPlans[];
  /** The parent fields the family's children roll up, one per line. */
  rollups?: readonly PlatformRollup[];
  /** The records the family's plans create, each with the plan the org saves it by. */
  created?: readonly CreatedPlans[];
}

/** A step of a resolved plan: a phase and the name it has in the standard plan, if it has one. */
interface Step {
  name?: PhaseName;
  run: Phase;
}

const gap = (message: string, ctx: NativeContext) => new NotImplementedError(message, ctx.loc);

/** The value of a setting a plan reads: a setting the mirror did not read is a Gap naming it. */
export function settingOf(ctx: NativeContext, settings: OrgSettings, setting: OrgSetting): boolean {
  const value = settings[setting];
  if (value !== undefined) return value;
  const err = gap(`org setting ${setting} is not read in this run (the schema carries no value): pass its flag, on the command line or in .napexrc`, ctx);
  if (!ctx.census) throw err;
  // A census run (docs/explanation/design/tests.md) reads an unread setting as off.
  ctx.census.record(err, 'setting-false');
  return false;
}

/** The settings as a phase reads them: a setting the mirror did not read is a Gap naming it, not a guess. */
export function guarded(ctx: NativeContext, settings: OrgSettings): OrgSettings {
  return new Proxy(settings, {
    get: (target, key) => (typeof key === 'string' && key in target ? settingOf(ctx, target, key as OrgSetting) : undefined),
  });
}

/** Whether a difference applies under the settings; a setting that is unread, or has a value no recording covers, is a Gap naming the setting (and the value). */
function applies(ctx: NativeContext, settings: OrgSettings, d: DifferenceTerms): boolean {
  if (!d.when) return true;
  const value = settingOf(ctx, settings, d.when);
  if ((d.recorded ?? [true, false]).includes(value)) return value;
  const err = gap(`org setting ${d.when} = ${value} (no recording covers it)`, ctx);
  if (!ctx.census) throw err;
  // A census run takes the setting as it is.
  ctx.census.record(err, 'setting-as-is');
  return value;
}

/** The phases a plan runs under the settings, in order: the standard plan with each difference that applies. */
export function resolve(ctx: NativeContext, plan: SavePlan, settings: OrgSettings): Phase[] {
  let steps: Step[] = standardPlan.map((name) => ({ name, run: PHASES[name] }));
  for (const d of plan.differences) {
    if (!applies(ctx, settings, d)) continue;
    if (d.kind === 'without') steps = steps.filter((s) => !s.name || !d.names.includes(s.name));
    else if (d.kind === 'only') steps = steps.filter((s) => s.name && d.names.includes(s.name));
    else {
      const at = steps.findIndex((s) => s.name === d.anchor);
      // A plan that names a phase an earlier difference left out is a mistake in the plan, not in the user's code.
      if (at < 0) throw new Error(`save plan: no phase ${d.anchor} to put a phase ${d.kind}`);
      steps.splice(d.kind === 'before' ? at : at + 1, 0, { run: d.phase });
    }
  }
  return steps.map((s) => s.run);
}
