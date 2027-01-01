// The org settings of a run: the variant schema's values with the flags' on top, and the values no recording covers (docs/explanation/design/saves.md).

import type { OrgSetting, OrgSettings } from '@napex/schema';
import { withUncovered } from '@napex/apex-model';
import type { UserFlags } from '../setup/index.ts';

export interface ProjectFlags extends UserFlags {
  variant?: string;
  sources?: { path: string; namespace?: string }[];
  settings?: Partial<Record<OrgSetting, boolean>>;
  currency?: string;
  defaultDuplicateRules?: boolean;
  packages?: string[];
  fakes?: string;
  keyPrefixes?: Record<string, string>;
  leaveOut?: string[];
}

const SWITCHABLE: readonly OrgSetting[] = ['enhancedEmail', 'middleNames', 'nameSuffixes', 'productSchedules'];

export function settingsWithFlags(base: OrgSettings, given: ProjectFlags['settings']): OrgSettings {
  const out = { ...base };
  const uncovered: Partial<Record<OrgSetting, boolean>> = {};
  for (const [name, value] of Object.entries(given ?? {}) as [OrgSetting, boolean][]) {
    if (!SWITCHABLE.includes(name) && value !== base[name]) uncovered[name] = value;
    out[name] = value;
  }
  return withUncovered(out, uncovered);
}
