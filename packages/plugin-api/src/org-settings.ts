// The org settings a save plan can depend on (docs/explanation/design/saves.md): their names and the typed value that carries them. The mirror reads them, the save reads the value.

/** Every setting Napex knows, one per line. */
export const ORG_SETTINGS = [
  'personAccounts',
  'multiCurrency',
  'enhancedEmail',
  'contactsToMultipleAccounts',
  'productSchedules',
] as const;

export type OrgSetting = (typeof ORG_SETTINGS)[number];

/** Each setting `true`, `false` or `undefined` (unread: the mirror does not know, and no value is assumed). */
export type OrgSettings = { [S in OrgSetting]: boolean | undefined };

const UNCOVERED = Symbol.for('napex.uncoveredSettings');

/** `settings` with the settings whose value no recording covers (a project asked for it, no org was recorded with it): a save is a Gap naming each. The marks travel with a copy (`{ ...settings }`) and show to no other reader. */
export function withUncovered(settings: OrgSettings, uncovered: Partial<Record<OrgSetting, boolean>>): OrgSettings {
  return Object.keys(uncovered).length ? ({ ...settings, [UNCOVERED]: uncovered } as OrgSettings) : settings;
}

/** The settings of `settings` whose value no recording covers, with that value. */
export function uncoveredOf(settings: OrgSettings): Partial<Record<OrgSetting, boolean>> {
  return (settings as { [UNCOVERED]?: Partial<Record<OrgSetting, boolean>> })[UNCOVERED] ?? {};
}

/** A mirror built before org settings were read, a settings read that failed, or no mirror: nothing is known. */
export function unreadSettings(): OrgSettings {
  return Object.fromEntries(ORG_SETTINGS.map((s) => [s, undefined])) as OrgSettings;
}
