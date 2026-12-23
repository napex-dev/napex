// Setup records of the access source grants: a CustomPermission for each file, SetupEntityAccess for what a permission set lists (custom permissions and Apex classes), and PermissionSetGroupComponent for a group's sets, which its own permission set takes the access of (docs/explanation/design/project.md).

import type { LayeredFile, LayeredProfile, SourceFile } from '@napex/mirror';
import type { SetupBuilder } from './setup-users.ts';
import { builtInObjectPermissions } from './builtin-object-permissions.ts';

type Row = Record<string, string | number | boolean | null>;

/**
 * Every profile has a permission set of its own (`IsOwnedByProfile`), which says what the profile may do, and the running user is assigned the one of
 * their profile: code that asks the user's permission sets whether they may customize the application finds it there (case soql/166).
 */
export function addProfilePermissionSets(b: SetupBuilder, runningProfileId: string): void {
  for (const profile of b.rows('Profile')) {
    // A profile of source that lists grants has its set already (addObjectAccess).
    const existing = b.find('PermissionSet', 'ProfileId', String(profile.Id));
    const id = existing?.Id ?? b.idOf('0PS');
    if (!existing) b.add('PermissionSet', {
      Id: id,
      Name: `X${profile.Id}`,
      Label: String(profile.Id),
      LicenseId: profile.UserLicenseId ?? null,
      ProfileId: profile.Id!,
      IsOwnedByProfile: true,
      IsCustom: false,
      Type: 'Profile',
      Description: BUILT_IN_PROFILE_SET,
      PermissionsCustomizeApplication: profile.PermissionsCustomizeApplication ?? false,
      PermissionsModifyAllData: profile.PermissionsModifyAllData ?? false,
      PermissionsAuthorApex: profile.PermissionsAuthorApex ?? false,
    });
    if (!existing) for (const row of builtInObjectPermissions(String(profile.Name), String(id))) b.add('ObjectPermissions', { Id: b.idOf('110'), ...row });
    if (profile.Id === runningProfileId) b.add('PermissionSetAssignment', { Id: b.idOf('0Pa'), PermissionSetId: id, AssigneeId: b.runningUser, IsActive: true });
  }
}

/** The row of a name as a folder of this namespace means it: its own, else the project's, else any. `ns__Name` names a library's. */
export function rowNamed(b: SetupBuilder, sobject: string, key: string, name: string, namespace: string | null): Row | undefined {
  const rows = b.rows(sobject);
  const hit = (own: string, ns: string | null) => rows.find((r) => String(r[key]).toLowerCase() === own.toLowerCase() && (r.NamespacePrefix ?? null) === ns);
  const at = name.indexOf('__');
  const qualified = at > 0 ? hit(name.slice(at + 2), name.slice(0, at)) : undefined;
  return qualified ?? hit(name, namespace) ?? hit(name, null) ?? rows.find((r) => String(r[key]).toLowerCase() === name.toLowerCase());
}

/** The Description of the permission set of a profile defined in source: the run's access check restricts such a profile (stdlib/src/access.ts holds the same text). */
const SOURCE_PROFILE = 'Profile defined in source';
/** The Description of the set of a built-in profile (the same text is in stdlib/src/access.ts, which does not hold a System Administrator to field permissions by it). */
const BUILT_IN_PROFILE_SET = 'Built-in profile';

const nameOf = (file: SourceFile): string => decodeURIComponent(file.name);
const tag = (xml: string, name: string): string | undefined => new RegExp(`<${name}>([\\s\\S]*?)</${name}>`).exec(xml)?.[1]?.trim();

/** The values of `<child>` in each `<block>` whose `<enabled>` is true. */
function enabled(xml: string, block: string, child: string): string[] {
  const out: string[] = [];
  for (const m of xml.matchAll(new RegExp(`<${block}>([\\s\\S]*?)</${block}>`, 'g'))) if (tag(m[1]!, 'enabled') === 'true') out.push(tag(m[1]!, child) ?? '');
  return out.filter(Boolean);
}

/** A CustomPermission row for each `*.customPermission-meta.xml`: its DeveloperName, label, description and namespace (case tests/Tst_CustomPermissions). */
export function addCustomPermissions(b: SetupBuilder, files: LayeredFile[]): void {
  for (const { file, namespace } of files.filter((f) => f.kind === 'customPermission')) {
    const name = nameOf(file);
    const xml = file.text();
    b.add('CustomPermission', {
      Id: b.idOf('0CP'),
      DeveloperName: name,
      MasterLabel: tag(xml, 'label') ?? name,
      NamespacePrefix: namespace,
      Language: 'en_US',
      IsLicensed: false,
      Description: tag(xml, 'description') ?? null,
    });
  }
}

/** The blocks `<block>...</block>` of a file, each as its child values by element name. */
function blocks(xml: string, block: string): Record<string, string>[] {
  return [...xml.matchAll(new RegExp(`<${block}>([\\s\\S]*?)</${block}>`, 'g'))].map((m) => Object.fromEntries([...m[1]!.matchAll(/<(\w+)>([\s\S]*?)<\/\1>/g)].map((c) => [c[1]!, c[2]!.trim()])));
}

/**
 * ObjectPermissions and FieldPermissions rows for what each profile and permission set of source grants, its user permissions on the
 * set, and SetupEntityAccess for the classes a profile gives (docs/explanation/design/access.md, docs/explanation/design/preview.md). A profile is held by a permission set of its own,
 * as in the org (IsOwnedByProfile). The System Administrator profile has none: it is not restricted.
 */
export function addObjectAccess(b: SetupBuilder, files: LayeredFile[], profiles: readonly LayeredProfile[], classIds: ReadonlyMap<string, string>): void {
  for (const profile of profiles) {
    const owner = profile.name === 'Admin' ? undefined : b.find('Profile', 'Name', profile.name);
    if (!owner || b.find('PermissionSet', 'ProfileId', String(owner.Id))) continue;
    const set: Row = { Id: b.idOf('0PS'), Name: `X${owner.Id}`, Label: profile.name, IsOwnedByProfile: true, IsCustom: false, Type: 'Profile', Description: SOURCE_PROFILE, ProfileId: owner.Id! };
    b.add('PermissionSet', set);
    addGrantRows(b, set, {
      userPermissions: profile.entries('userPermissions', 'name'),
      objectPermissions: profile.entries('objectPermissions', 'object'),
      fieldPermissions: profile.entries('fieldPermissions', 'field'),
    });
    for (const entry of profile.entries('classAccesses', 'apexClass')) {
      const id = entry.enabled === 'true' ? classIds.get((entry.apexClass ?? '').toLowerCase()) : undefined;
      if (id) b.add('SetupEntityAccess', { Id: b.idOf('0J0'), ParentId: set.Id!, SetupEntityId: id, SetupEntityType: 'ApexClass' });
    }
  }
  for (const { file, kind, namespace } of files) {
    const muting = kind === 'mutingPermissionSet';
    if (!muting && kind !== 'permissionSet') continue;
    const set = muting ? rowNamed(b, 'MutingPermissionSet', 'DeveloperName', nameOf(file), namespace) : rowNamed(b, 'PermissionSet', 'Name', nameOf(file), namespace);
    if (!set) continue;
    const xml = file.text();
    addGrantRows(b, set, {
      userPermissions: blocks(xml, 'userPermissions'),
      objectPermissions: blocks(xml, 'objectPermissions'),
      fieldPermissions: blocks(xml, 'fieldPermissions'),
    });
  }
}

/** What a profile or a permission set grants, one entry per element of the metadata. */
interface Grants {
  userPermissions: Record<string, string>[];
  objectPermissions: Record<string, string>[];
  fieldPermissions: Record<string, string>[];
}

/** The rows of a set's grants, and its user permissions on the set. */
function addGrantRows(b: SetupBuilder, set: Row, grants: Grants): void {
  for (const p of grants.userPermissions) {
    if (p.enabled === 'true' && p.name) set[`Permissions${p.name}`] = true;
  }
  for (const o of grants.objectPermissions) {
    b.add('ObjectPermissions', {
      Id: b.idOf('110'),
      ParentId: set.Id!,
      SobjectType: o.object ?? '',
      PermissionsCreate: o.allowCreate === 'true',
      PermissionsRead: o.allowRead === 'true',
      PermissionsEdit: o.allowEdit === 'true',
      PermissionsDelete: o.allowDelete === 'true',
      PermissionsViewAllRecords: o.viewAllRecords === 'true',
      PermissionsModifyAllRecords: o.modifyAllRecords === 'true',
    });
  }
  for (const f of grants.fieldPermissions) {
    b.add('FieldPermissions', {
      Id: b.idOf('01k'),
      ParentId: set.Id!,
      SobjectType: (f.field ?? '').split('.')[0] ?? '',
      Field: f.field ?? '',
      PermissionsRead: f.readable === 'true',
      PermissionsEdit: f.editable === 'true',
    });
  }
}

/** The CustomPermission of a name a set lists, which may carry its namespace: `ns__Name`. */
function permissionNamed(b: SetupBuilder, name: string, namespace: string | null): Row | undefined {
  const [ns, own] = name.includes('__') ? [name.slice(0, name.indexOf('__')), name.slice(name.indexOf('__') + 2)] : [namespace, name];
  const hit = (n: string | null) => b.rows('CustomPermission').find((r) => String(r.DeveloperName).toLowerCase() === own.toLowerCase() && (r.NamespacePrefix ?? null) === n);
  return hit(ns ?? null) ?? hit(null);
}

/**
 * SetupEntityAccess for each custom permission and Apex class a permission set lists as enabled, parented by the set (cases tests/Tst_CustomPermissions).
 * A muting set has rows of its own for the custom permissions it lists, and a group's own permission set holds the rows of each set in it
 * less those its muting sets list (case tests/Tst_MutedAccess). A PermissionSetGroupComponent names each set and muting set of a group.
 */
export function addGrants(b: SetupBuilder, files: LayeredFile[], classIds: ReadonlyMap<string, string>): void {
  const grants = new Map<string, Row[]>();
  for (const { file, kind, namespace } of files) {
    const muting = kind === 'mutingPermissionSet';
    if (!muting && kind !== 'permissionSet') continue;
    const set = muting ? rowNamed(b, 'MutingPermissionSet', 'DeveloperName', nameOf(file), namespace) : rowNamed(b, 'PermissionSet', 'Name', nameOf(file), namespace);
    if (!set) continue;
    const xml = file.text();
    const rows: Row[] = [];
    for (const name of enabled(xml, 'customPermissions', 'name')) {
      const permission = permissionNamed(b, name, namespace);
      if (permission) rows.push({ Id: b.idOf('0J0'), ParentId: set.Id!, SetupEntityId: permission.Id!, SetupEntityType: 'CustomPermission' });
    }
    for (const name of muting ? [] : enabled(xml, 'classAccesses', 'apexClass')) {
      const id = classIds.get(name.toLowerCase());
      if (id) rows.push({ Id: b.idOf('0J0'), ParentId: set.Id!, SetupEntityId: id, SetupEntityType: 'ApexClass' });
    }
    grants.set(String(set.Id), rows);
    for (const row of rows) b.add('SetupEntityAccess', row);
  }
  for (const { file, namespace } of files.filter((f) => f.kind === 'permissionSetGroup')) {
    const group = rowNamed(b, 'PermissionSetGroup', 'DeveloperName', nameOf(file), namespace);
    const own = group && b.find('PermissionSet', 'PermissionSetGroupId', String(group.Id));
    if (!group || !own) continue;
    const xml = file.text();
    const componentsNamed = (tagName: string, sobject: string, key: string): Row[] =>
      [...xml.matchAll(new RegExp(`<${tagName}>([\\s\\S]*?)</${tagName}>`, 'g'))].flatMap((m): Row[] => {
        const found = rowNamed(b, sobject, key, m[1]!.trim(), namespace);
        return found ? [found] : [];
      });
    const members = componentsNamed('permissionSets', 'PermissionSet', 'Name');
    // A muting set of the group is a component too: the run takes what it lists from the group's members (case tests/Tst_PermissionSetKinds).
    const muting = componentsNamed('mutingPermissionSets', 'MutingPermissionSet', 'DeveloperName');
    const muted = new Set(muting.flatMap((m) => (grants.get(String(m.Id)) ?? []).map((row) => row.SetupEntityId)));
    for (const set of [...members, ...muting]) b.add('PermissionSetGroupComponent', { Id: b.idOf('0PM'), PermissionSetGroupId: group.Id!, PermissionSetId: set.Id! });
    for (const member of members) {
      for (const row of grants.get(String(member.Id)) ?? []) if (!muted.has(row.SetupEntityId!)) b.add('SetupEntityAccess', { ...row, Id: b.idOf('0J0'), ParentId: own.Id! });
    }
  }
}
