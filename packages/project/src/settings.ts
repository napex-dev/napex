// The org settings of a run: the variant schema's values with the flags' on top, and the values no recording covers (docs/explanation/design/saves.md).

import type { OrgSetting, OrgSettings } from '@napex/mirror';
import { withUncovered } from '@napex/plugin-api';
import type { ProjectFlags } from './open.ts';

/** The settings a switch changes on any standard schema; the others are one-way, each with a variant of its own (docs/explanation/design/saves.md). */
export const SWITCHABLE: readonly OrgSetting[] = ['enhancedEmail', 'productSchedules'];

/**
 * The variant schema's settings with the flags' on top. A one-way setting the schema does not have, and no variant has either
 * (`--multi-currency`), does not stop the project from opening: its schema is the variant's, and a save is a Gap naming the setting and the value
 * (docs/explanation/design/saves.md), since no recording of an org with it exists.
 */
export function settingsWithFlags(base: OrgSettings, given: ProjectFlags['settings']): OrgSettings {
  const out = { ...base };
  const uncovered: Partial<Record<OrgSetting, boolean>> = {};
  for (const [name, value] of Object.entries(given ?? {}) as [OrgSetting, boolean][]) {
    if (!SWITCHABLE.includes(name) && value !== base[name]) uncovered[name] = value;
    out[name] = value;
  }
  return withUncovered(out, uncovered);
}
