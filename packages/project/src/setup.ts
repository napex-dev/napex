// Setup records of a run: the default org's built-in ones, the running user shaped by flags, and the profiles, permission sets, groups, queues, roles and email templates of source, by name (docs/explanation/design/project.md).

import { layerFiles, layerProfiles, NAMESPACED, standardSetupRecords, type SourceFolder, type SourceKind } from '@napex/mirror';
import { addCustomPermissions, addGrants, addObjectAccess, addProfilePermissionSets, rowNamed } from './setup-permissions.ts';
import { addRoleHierarchy, type SourceXml } from './setup-hierarchy.ts';
import { siteSource, type SiteSource } from './setup-sites.ts';
import { addBuiltInUsers, addSites, ORG_ID_LOWER, type SetupBuilder } from './setup-users.ts';
import { emailFolderRow, emailTemplateRow } from './email-templates.ts';
import { staticResourceRow } from './static-resources.ts';

type Row = Record<string, string | number | boolean | null>;
export type SetupSet = { sobject: string; rows: Row[] };

/** What the command line says about the running user. */
export interface UserFlags {
  /** `--user-name`: the running user's username. */
  userName?: string;
  /** `--role`: the name of a role in source the user has. */
  role?: string;
  /** `--assign-perms`: permission sets (built in or in source) assigned to the user. */
  assignPerms?: string[];
  /** `apexTestAccess.permissionSets` of sfdx-project.json: assigned when `--assign-perms` is not given, those the source lacks skipped. Taking the key for a test run is a judgment (docs/explanation/design/access.md). */
  testAccessPerms?: string[];
  /** `--assign-psg`: permission set groups in source assigned to the user. */
  assignPsg?: string[];
  /** `--locale` and `--timezone`: the user's LocaleSidKey and TimeZoneSidKey (GMT and en_US when not given). */
  locale?: string;
  timeZone?: string;
}

/** The running user's and the organization's Id in rows made before the run's own Ids are known. */
const RUNNING_USER = '<running user>';
const ORGANIZATION = '<organization>';

const DEFAULT_USERNAME = 'test-user@example.com';
const SYSTEM_ADMINISTRATOR = 'System Administrator';

/** The metadata kinds that are a setup record of their name and label: the object and the row. */
const KINDS: Partial<Record<SourceKind, { sobject: string; prefix: string; row: (name: string, label: string) => Row }>> = {
  permissionSet: { sobject: 'PermissionSet', prefix: '0PS', row: (name, label) => ({ Name: name, Label: label, IsOwnedByProfile: false, IsCustom: true }) },
  mutingPermissionSet: { sobject: 'MutingPermissionSet', prefix: '0QM', row: (name, label) => ({ DeveloperName: name, MasterLabel: label }) },
  permissionSetGroup: { sobject: 'PermissionSetGroup', prefix: '0PG', row: (name, label) => ({ DeveloperName: name, MasterLabel: label, Status: 'Updated' }) },
  group: { sobject: 'Group', prefix: '00G', row: (name, label) => ({ DeveloperName: name, Name: label, Type: 'Regular' }) },
  queue: { sobject: 'Group', prefix: '00G', row: (name, label) => ({ DeveloperName: name, Name: label, Type: 'Queue' }) },
  role: { sobject: 'UserRole', prefix: '00E', row: (name, label) => ({ DeveloperName: name, Name: label }) },
};

/** Every metadata kind setup reads a file of per component. Profiles merge instead (`layerProfiles`). */
const SETUP_KINDS: SourceKind[] = [
  'permissionSet',
  'mutingPermissionSet',
  'permissionSetGroup',
  'group',
  'queue',
  'role',
  'customPermission',
  'emailTemplate',
  'emailFolder',
  'site',
  'experienceSite',
  'staticResource',
];

/** The UserType of a user whose profile has the licence (lowercase name), as the org's profiles show it. A licence left out gives Standard. */
const LICENSE_USER_TYPES: Record<string, string> = {
  'authenticated website': 'CspLitePortal',
  'chatter external': 'CsnOnly',
  'chatter free': 'CsnOnly',
  'customer community': 'CspLitePortal',
  'customer community login': 'CspLitePortal',
  'customer community plus': 'PowerCustomerSuccess',
  'customer community plus login': 'PowerCustomerSuccess',
  'customer portal manager custom': 'PowerCustomerSuccess',
  'customer portal manager standard': 'PowerCustomerSuccess',
  'external apps login': 'CspLitePortal',
  'external identity': 'CspLitePortal',
  'gold partner': 'PowerPartner',
  'guest user license': 'Guest',
  'high volume customer portal': 'CspLitePortal',
  'partner community': 'PowerPartner',
  'partner community login': 'PowerPartner',
  'silver partner': 'PowerPartner',
};

/** The setup records of a run as sets by SObject. The running user's Id is `RUNNING_USER` until `withRunningUser` names it. Stops on a flag that names nothing. */
export function setupRecords(folders: SourceFolder[], flags: UserFlags = {}, classIds: ReadonlyMap<string, string> = new Map()): SetupSet[] {
  const sets = new Map<string, Row[]>();
  const add = (sobject: string, row: Row) => sets.set(sobject, [...(sets.get(sobject) ?? []), row]);
  // A profile that ships with the org was created by the org's own user (case soql/142).
  for (const [sobject, rows] of Object.entries(standardSetupRecords())) for (const row of rows) add(sobject, sobject === 'Profile' ? { ...row, CreatedById: RUNNING_USER } : row);

  // The org itself: a sandbox, as the scratch org the recordings come from is; its locale and time zone are the user's defaults (`--locale`, `--timezone`).
  add('Organization', {
    Id: ORGANIZATION,
    Name: 'Napex Org',
    IsSandbox: true,
    OrganizationType: 'Developer Edition',
    // The org was made by its first user, some time ago (case soql/160); Nebula Logger's home page shows both.
    CreatedById: RUNNING_USER,
    CreatedDate: '2020-01-01T00:00:00.000Z',
    InstanceName: 'SBX0',
    NamespacePrefix: null,
    DefaultLocaleSidKey: flags.locale ?? 'en_US',
    TimeZoneSidKey: flags.timeZone ?? 'GMT',
    LanguageLocaleKey: 'en_US',
    // The country of the org the recordings come from (case soql/316).
    SignupCountryIsoCode: 'US',
    FiscalYearStartMonth: 1,
    UsesStartDateAsFiscalYearName: false,
  });

  const counters = new Map<string, number>();
  const idOf = (prefix: string): string => {
    const n = (counters.get(prefix) ?? 0) + 1;
    counters.set(prefix, n);
    return `${prefix}SB2${String(n).padStart(9, '0')}`;
  };
  const taken = (sobject: string, key: string, name: string, namespace: string | null = null) =>
    (sets.get(sobject) ?? []).some((r) => String(r[key]).toLowerCase() === name.toLowerCase() && (r.NamespacePrefix ?? null) === namespace);
  /** What marks a row as a library's, on the objects whose components a namespace tells apart. */
  const prefixed = (namespace: string | null): Row => (namespace ? { NamespacePrefix: namespace } : {});

  const profiles = layerProfiles(folders);
  for (const { name, value } of profiles) {
    // The metadata name of the System Administrator profile is Admin; the built-in row is it.
    if (name === 'Admin' || taken('Profile', 'Name', name)) continue;
    // A profile's <userLicense> is the Name of a UserLicense row; one the org does not list leaves the profile with none.
    const license = value('userLicense');
    const licenseRow = license === undefined ? undefined : (sets.get('UserLicense') ?? []).find((r) => String(r.Name).toLowerCase() === license.toLowerCase());
    // The UserType of the profile's users follows its licence (the org's own profiles show the pairs); a licence not listed is Standard.
    add('Profile', { Id: idOf('00e'), Name: name, UserType: (license !== undefined && LICENSE_USER_TYPES[license.toLowerCase()]) || 'Standard', ...(licenseRow && { UserLicenseId: licenseRow.Id! }) });
  }

  // One file for each component: a later folder's (docs/explanation/design/project.md).
  const found = layerFiles(folders, SETUP_KINDS);
  const roleFiles: SourceXml[] = [];
  const groupFiles: SourceXml[] = [];
  const sites: SiteSource[] = [];
  for (const { file, kind: metadata, namespace } of found) {
    if (metadata === 'site' || metadata === 'experienceSite') {
      const site = siteSource(file);
      if (!sites.some((s) => s.name.toLowerCase() === site.name.toLowerCase())) sites.push(site);
      continue;
    }
    if (metadata === 'emailTemplate') {
      const template = emailTemplateRow(file);
      if (!taken('EmailTemplate', 'DeveloperName', String(template.DeveloperName), namespace)) add('EmailTemplate', { Id: idOf('00X'), ...template, ...prefixed(namespace) });
      continue;
    }
    if (metadata === 'staticResource') {
      const resource = staticResourceRow(file);
      if (!taken('StaticResource', 'Name', String(resource.Name), namespace)) add('StaticResource', { Id: idOf('081'), ...resource, CreatedById: RUNNING_USER, CreatedDate: '2020-01-01T00:00:00.000Z', ...prefixed(namespace) });
      continue;
    }
    if (metadata === 'emailFolder') {
      const folder = emailFolderRow(file);
      if (!taken('Folder', 'DeveloperName', String(folder.DeveloperName), namespace)) add('Folder', { Id: idOf('00l'), ...folder, ...prefixed(namespace) });
      continue;
    }
    const kind = KINDS[metadata];
    if (!kind) continue;
    const name = decodeURIComponent(file.name);
    const xml = file.text();
    const label = /<(?:label|name)>([\s\S]*?)<\/(?:label|name)>/.exec(xml)?.[1] ?? name;
    const own = NAMESPACED.has(metadata) ? namespace : null;
    const row: Row = { Id: idOf(kind.prefix), ...kind.row(name, label), ...prefixed(own) };
    if (taken(kind.sobject, kind.sobject === 'Group' || kind.sobject === 'UserRole' || kind.sobject === 'PermissionSetGroup' ? 'DeveloperName' : 'Name', name, own)) continue;
    add(kind.sobject, row);
    if (kind.sobject === 'UserRole') roleFiles.push({ name, xml });
    if (kind.sobject === 'Group') groupFiles.push({ name, xml });
    // A permission set group is stored with a permission set of its own, the one an assignment of the group is against.
    if (kind.sobject === 'PermissionSetGroup') add('PermissionSet', { Id: idOf('0PS'), Name: name, Label: label, IsOwnedByProfile: false, IsCustom: true, Type: 'Group', PermissionSetGroupId: row.Id!, ...prefixed(own) });
  }

  const builder: SetupBuilder = { add, idOf, runningUser: RUNNING_USER, find: (sobject, key, name) => (sets.get(sobject) ?? []).find((r) => String(r[key]).toLowerCase() === name.toLowerCase()), rows: (sobject) => sets.get(sobject) ?? [] };
  addRoleHierarchy(builder, roleFiles, groupFiles);
  addCustomPermissions(builder, found);
  addGrants(builder, found, classIds);
  addObjectAccess(builder, found, profiles, classIds);

  // A template's FolderId is the Folder of the directory it sits in.
  for (const template of sets.get('EmailTemplate') ?? []) {
    const folder = rowNamed(builder, 'Folder', 'DeveloperName', String(template.FolderName), (template.NamespacePrefix ?? null) as string | null);
    if (folder) template.FolderId = folder.Id ?? null;
  }

  // A flag names the project's component ahead of a library's of the same name; `ns__Name` names the library's.
  const find = (sobject: string, key: string, name: string): Row | undefined => rowNamed(builder, sobject, key, name, null);
  const profile = find('Profile', 'Name', SYSTEM_ADMINISTRATOR)!;
  const role = flags.role === undefined ? undefined : find('UserRole', 'DeveloperName', flags.role);
  if (flags.role !== undefined && !role) throw new Error(`--role ${flags.role} names no role in source (a *.role-meta.xml file of that name)`);
  add('User', {
    Id: RUNNING_USER,
    Username: flags.userName ?? DEFAULT_USERNAME,
    Email: flags.userName ?? DEFAULT_USERNAME,
    FirstName: 'Test',
    LastName: 'User',
    Name: 'Test User',
    Alias: 'tuser',
    // Every user has a nickname: an update of the running user (a test setting its Email) refuses a user without (case order/007).
    CommunityNickname: 'User00000000000000000001',
    IsActive: true,
    TimeZoneSidKey: flags.timeZone ?? 'GMT',
    LocaleSidKey: flags.locale ?? 'en_US',
    LanguageLocaleKey: 'en_US',
    EmailEncodingKey: 'UTF-8',
    UserType: 'Standard',
    ProfileId: profile.Id!,
    UserRoleId: role?.Id ?? null,
  });
  // The users every org has come after the running user, which is the first row of User.
  addBuiltInUsers(builder);
  addProfilePermissionSets(builder, String(profile.Id));
  addSites(builder, sites);
  const assign = (flag: string, names: string[] | undefined, sobject: string, key: string, column: string, label: string) => {
    for (const name of names ?? []) {
      const target = find(sobject, key, name);
      if (!target) throw new Error(`${flag} ${name} names no ${label} in source (a *.${label.replaceAll(' ', '').toLowerCase()}-meta.xml file of that name)`);
      add('PermissionSetAssignment', { Id: idOf('0Pa'), [column]: target.Id!, AssigneeId: RUNNING_USER, IsActive: true });
    }
  };
  assign('--assign-perms', flags.assignPerms, 'PermissionSet', 'Name', 'PermissionSetId', 'permission set');
  if (!flags.assignPerms) {
    for (const name of flags.testAccessPerms ?? []) {
      const target = find('PermissionSet', 'Name', name);
      if (target) add('PermissionSetAssignment', { Id: idOf('0Pa'), PermissionSetId: target.Id!, AssigneeId: RUNNING_USER, IsActive: true });
    }
  }
  assign('--assign-psg', flags.assignPsg, 'PermissionSetGroup', 'DeveloperName', 'PermissionSetGroupId', 'permission set group');
  return [...sets].map(([sobject, rows]) => ({ sobject, rows }));
}

/** The ApexClass rows of the project's classes (the org lists each, a library's under its namespace): queries for a class's Id find it. */
export function apexClassRows(classes: { name: string; namespace: string | null; source?: string; apiVersion?: number | null }[]): Row[] {
  return classes.map((c, i) => ({
    Id: `01pSB2${String(i + 1).padStart(9, '0')}`,
    Name: c.name,
    NamespacePrefix: c.namespace,
    Status: 'Active',
    IsValid: true,
    // A package's source is hidden in the org it is installed in; the project's own is the Body, with the API version its meta file (else the project) names.
    Body: c.namespace ? null : (c.source ?? null),
    ApiVersion: c.apiVersion ?? null,
  }));
}

/** The sets with the Id of the user the run executes as, and of the organization, in place of the placeholders. */
export function withRunningUser(sets: SetupSet[], id: string, organization = '00D000000000001AAA'): SetupSet[] {
  const ids: Record<string, string> = { [RUNNING_USER]: id, [ORGANIZATION]: organization };
  const swap = (v: string | number | boolean | null) => (typeof v !== 'string' ? v : v in ids ? ids[v]! : v.replaceAll(ORG_ID_LOWER, organization.toLowerCase()));
  return sets.map((s) => ({ sobject: s.sobject, rows: s.rows.map((r) => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, swap(v)]))) }));
}
