// The user a preview runs as: what can be chosen, a choice as a User of the org's records, and what is told of them (docs/explanation/design/preview.md).

import { idSuffix, type NativeContext, type SeedRecord, type UserSettings } from '@napex/plugin-api';
import { ORGANIZATION_ID, RUNNING_USER_ID, accessView, heldBy, readSetupRecords, rowsNamed, type StoredRecord } from '@napex/stdlib';
import type { PreviewUser, UserChoice, UserChoices } from './live-org.ts';
import type { OpenedProject } from './open.ts';

/** A chosen user: how a transaction runs as them, and the records to save first for a made-up one. */
export interface ChosenUser {
  settings: UserSettings & { id: string };
  records: SeedRecord[];
}

/** The number of each made-up choice's user, so that the same choice is the same user. */
export type MadeUpUsers = Map<string, number>;

/** An Id of the user range setup.ts and DML leave free: the run's own user is number 1. */
const localId = (prefix: string, n: number): string => {
  const id = `${prefix}5B2${String(n).padStart(9, '0')}`;
  return id + idSuffix(id);
};
const madeUpId = (n: number): string => localId('005', n);

const text = (r: StoredRecord | undefined, field: string): string | undefined => {
  const v = r?.fields.get(field.toLowerCase())?.value;
  return v?.t === 'String' ? v.v : undefined;
};
/** A seeded row may lack the Name the org would compose. */
const userName = (u: StoredRecord | undefined): string => text(u, 'Name') || [text(u, 'FirstName'), text(u, 'LastName')].filter(Boolean).join(' ') || (text(u, 'Username') ?? '');
const named = (ctx: NativeContext, sobject: string, field: string, name: string): StoredRecord | undefined => rowsNamed(ctx, sobject).find((r) => text(r, field)?.toLowerCase() === name.toLowerCase());
const namesOf = (ctx: NativeContext, sobject: string, field: string, keep: (r: StoredRecord) => boolean = () => true): string[] => rowsNamed(ctx, sobject).filter(keep).flatMap((r) => text(r, field) ?? []).sort();

export function choicesIn(ctx: NativeContext, madeUp: MadeUpUsers): UserChoices {
  const hidden = new Set([...madeUp.values()].map(madeUpId));
  const profiles = new Map(rowsNamed(ctx, 'Profile').map((p) => [p.id, text(p, 'Name') ?? '']));
  return {
    users: rowsNamed(ctx, 'User')
      .filter((u) => !hidden.has(u.id) && u.fields.get('isactive')?.value?.v !== false)
      .map((u) => ({ username: text(u, 'Username') ?? '', name: userName(u), profile: profiles.get(text(u, 'ProfileId') ?? '') ?? '' })),
    profiles: [...profiles.values()].sort(),
    permissionSets: namesOf(ctx, 'PermissionSet', 'Name', (s) => s.fields.get('isownedbyprofile')?.value?.v !== true && text(s, 'Type') !== 'Group'),
    permissionSetGroups: namesOf(ctx, 'PermissionSetGroup', 'DeveloperName'),
    roles: namesOf(ctx, 'UserRole', 'DeveloperName'),
  };
}

/** The settings of a user's row, the run's own where it says nothing. */
function settingsOf(ctx: NativeContext, row: StoredRecord): ChosenUser['settings'] {
  const own = ctx.user();
  const language = text(row, 'LanguageLocaleKey');
  return { id: row.id, timeZone: text(row, 'TimeZoneSidKey') ?? own.timeZone, locale: text(row, 'LocaleSidKey') ?? own.locale, ...(language && { language }), ...(own.currency && { currency: own.currency }) };
}

/** The user a choice names over the org's records, or why it names none. */
export function chooseIn(ctx: NativeContext, choice: UserChoice, madeUp: MadeUpUsers): ChosenUser | { refused: string } {
  if ('username' in choice) {
    const row = named(ctx, 'User', 'Username', choice.username);
    return row ? { settings: settingsOf(ctx, row), records: [] } : { refused: `no user ${choice.username} in the org` };
  }
  const missing: string[] = [];
  const find = (sobject: string, field: string, name: string, what: string): StoredRecord | undefined => {
    const found = named(ctx, sobject, field, name);
    if (!found) missing.push(`no ${what} ${name} in the project`);
    return found;
  };
  const profile = find('Profile', 'Name', choice.profile, 'profile');
  const sets = (choice.permissionSets ?? []).map((name) => find('PermissionSet', 'Name', name, 'permission set'));
  const groups = (choice.permissionSetGroups ?? []).map((name) => find('PermissionSetGroup', 'DeveloperName', name, 'permission set group'));
  const role = choice.role === undefined ? undefined : find('UserRole', 'DeveloperName', choice.role, 'role');
  if (missing.length) return { refused: missing.join('; ') };

  const lower = (names: string[] = []) => [...new Set(names.map((n) => n.toLowerCase()))].sort();
  const key = JSON.stringify([choice.profile.toLowerCase(), lower(choice.permissionSets), lower(choice.permissionSetGroups), choice.role?.toLowerCase() ?? null]);
  const n = madeUp.get(key) ?? madeUp.size + 2;
  madeUp.set(key, n);
  const id = madeUpId(n);
  const base = ctx.user();
  const username = `preview-user-${n}@napex.example.com`;
  const user = {
    Id: id,
    Username: username,
    Email: username,
    FirstName: 'Preview',
    LastName: `User ${n}`,
    Name: `Preview User ${n}`,
    Alias: `prev${n}`,
    CommunityNickname: `preview${n}`,
    IsActive: true,
    TimeZoneSidKey: base.timeZone,
    LocaleSidKey: base.locale,
    LanguageLocaleKey: 'en_US',
    EmailEncodingKey: 'UTF-8',
    UserType: text(profile, 'UserType') ?? 'Standard',
    ProfileId: profile!.id,
    UserRoleId: role?.id ?? null,
  };
  const own = rowsNamed(ctx, 'PermissionSet').filter((s) => text(s, 'ProfileId') === profile!.id);
  const held = [...[...own, ...sets].map((s) => ({ PermissionSetId: s!.id })), ...groups.map((g) => ({ PermissionSetGroupId: g!.id }))];
  const assignments = held.map((target, i) => ({ Id: localId('0Pa', n * 1000 + i), ...target, AssigneeId: id, IsActive: true }));
  const records = readSetupRecords([{ sobject: 'User', rows: [user] }, { sobject: 'PermissionSetAssignment', rows: assignments }], (name) => ctx.sobject(name));
  return { settings: { id, timeZone: base.timeZone, locale: base.locale, ...(base.currency && { currency: base.currency }) }, records };
}

/** What the host is told of the user a transaction runs as. */
export function previewUserIn(ctx: NativeContext, project: OpenedProject): PreviewUser {
  const id = ctx.user().id ?? RUNNING_USER_ID;
  const row = rowsNamed(ctx, 'User').find((u) => u.id === id);
  const view = accessView(ctx);
  const customPermissions = rowsNamed(ctx, 'CustomPermission')
    .map((p) => [text(p, 'NamespacePrefix'), text(p, 'DeveloperName')].filter(Boolean).join('__'))
    .filter((name) => view.hasCustomPermission(name));
  // Read off the setup rows as source gives them: a permission the schema has no field for is still one the user has.
  const held = new Set(heldBy(ctx, id).routes.map((r) => r.id.slice(0, 15)));
  const sets = project.setupRecords(RUNNING_USER_ID, ORGANIZATION_ID).find((s) => s.sobject === 'PermissionSet')?.rows ?? [];
  const userPermissions = sets
    .filter((s) => held.has(String(s.Id).slice(0, 15)))
    .flatMap((s) => Object.entries(s).flatMap(([field, value]) => (value === true && field.startsWith('Permissions') ? [field.slice('Permissions'.length)] : [])));
  return {
    id,
    username: text(row, 'Username') ?? '',
    name: userName(row),
    profile: text(rowsNamed(ctx, 'Profile').find((p) => p.id === text(row, 'ProfileId')), 'Name') ?? '',
    ...(text(row, 'LanguageLocaleKey') && { language: text(row, 'LanguageLocaleKey')! }),
    customPermissions: customPermissions.sort(),
    userPermissions: [...new Set(userPermissions)].sort(),
  };
}
