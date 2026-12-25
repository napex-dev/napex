// Order of execution, the save plan value: the standard plan and its differences (a phase added before or after a named phase, phases left out, only some kept), each naming the org setting it needs and the fields it touches (docs/explanation/design/saves.md).

import type { SaveHost } from '../save-host.ts';
import { NotImplementedError, type GapKind, type OrgSetting, type OrgSettings, type SObjectDescribe, type Value } from '@napex/apex-model';
import type { PhaseName } from '../phases/names.ts';
import type { Phase, TriggerOp } from './types.ts';

export interface DifferenceTerms {
  when?: OrgSetting;
  recorded?: readonly boolean[];
  touches: readonly string[];
}

export type Difference = DifferenceTerms &
  (
    | { kind: 'before' | 'after'; anchor: PhaseName; phase: Phase }
    | { kind: 'without'; names: readonly PhaseName[] }
    | { kind: 'only'; names: readonly PhaseName[] }
  );

export class SavePlan {
  readonly differences: readonly Difference[];

  readonly probeCase?: string;

  constructor(differences: readonly Difference[] = [], probeCase?: string) {
    this.differences = differences;
    if (probeCase !== undefined) this.probeCase = probeCase;
  }

  pinnedBy(probeCase: string): SavePlan {
    return new SavePlan(this.differences, probeCase);
  }

  before(anchor: PhaseName, phase: Phase, terms: DifferenceTerms): SavePlan {
    return new SavePlan([...this.differences, { kind: 'before', anchor, phase, ...terms }], this.probeCase);
  }

  after(anchor: PhaseName, phase: Phase, terms: DifferenceTerms): SavePlan {
    return new SavePlan([...this.differences, { kind: 'after', anchor, phase, ...terms }], this.probeCase);
  }

  without(names: readonly PhaseName[], terms: DifferenceTerms): SavePlan {
    return new SavePlan([...this.differences, { kind: 'without', names, ...terms }], this.probeCase);
  }

  only(names: readonly PhaseName[], terms: DifferenceTerms): SavePlan {
    return new SavePlan([...this.differences, { kind: 'only', names, ...terms }], this.probeCase);
  }
}

export const STANDARD = new SavePlan();

interface PlainVerb {
  plain: string;
}

export interface ObjectPlans {
  object: string;
  matches?: (describe: SObjectDescribe) => boolean;
  newDefaults?: Readonly<Record<string, Value>>;
  plans: Partial<Record<TriggerOp, SavePlan | PlainVerb>>;
}

interface CreatedPlans {
  object: string;
  by: string;
  plans: Partial<Record<'insert' | 'update', SavePlan>>;
  dml?: boolean;
}

export interface PlatformFamily {
  family: string;
  objects: readonly ObjectPlans[];
  created?: readonly CreatedPlans[];
}

const gap = (message: string, host: SaveHost, kind?: GapKind) => new NotImplementedError(message, host.loc, kind);

export function settingOf(host: SaveHost, settings: OrgSettings, setting: OrgSetting): boolean {
  const value = settings[setting];
  if (value !== undefined) return value;
  const err = gap(`org setting ${setting} is not read in this run (the schema carries no value): pass its flag, on the command line or in .napexrc`, host, 'project-data');
  if (!host.census) throw err;
  host.census.record(err, 'setting-false');
  return false;
}

export function guarded(host: SaveHost, settings: OrgSettings): OrgSettings {
  return new Proxy(settings, {
    get: (target, key) => (typeof key === 'string' && key in target ? settingOf(host, target, key as OrgSetting) : undefined),
  });
}
