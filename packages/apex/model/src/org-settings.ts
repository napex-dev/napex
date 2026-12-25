// The org settings a save plan can depend on (docs/explanation/design/saves.md): their names and the typed value that carries them. The schema readers read them, the save reads the value.

export const ORG_SETTINGS = [
  'personAccounts',
  'multiCurrency',
  'enhancedEmail',
  'contactsToMultipleAccounts',
  'productSchedules',
  'leadConvertRequiresValidation',
] as const;

export type OrgSetting = (typeof ORG_SETTINGS)[number];

export type OrgSettings = { [S in OrgSetting]: boolean | undefined };

const UNCOVERED = Symbol.for('napex.uncoveredSettings');

export function withUncovered(settings: OrgSettings, uncovered: Partial<Record<OrgSetting, boolean>>): OrgSettings {
  return Object.keys(uncovered).length ? ({ ...settings, [UNCOVERED]: uncovered } as OrgSettings) : settings;
}

export function uncoveredOf(settings: OrgSettings): Partial<Record<OrgSetting, boolean>> {
  return (settings as { [UNCOVERED]?: Partial<Record<OrgSetting, boolean>> })[UNCOVERED] ?? {};
}

export function unreadSettings(): OrgSettings {
  return Object.fromEntries(ORG_SETTINGS.map((s) => [s, undefined])) as OrgSettings;
}
