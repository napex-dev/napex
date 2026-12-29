// Setup records of the access source grants: a CustomPermission for each file, SetupEntityAccess for what a permission set lists (custom permissions and Apex classes), and PermissionSetGroupComponent for a group's sets, which its own permission set takes the access of (docs/explanation/design/project.md).

import { childEntries, childText, childrenNamed, type LayeredFile, type LayeredProfile, type SourceFile, type XmlNode } from '@napex/schema';
import type { SetupBuilder } from './setup-users.ts';
import { BUILT_IN_PROFILE_SET, type FieldGrant, type InstallKind, type ObjectGrant, SOURCE_PROFILE, takesPackageGrants } from '@napex/org/access';
import { builtInObjectPermissions } from './builtin-object-permissions.ts';

type Row = Record<string, string | number | boolean | null>;

export function addProfilePermissionSets(b: SetupBuilder, runningProfileId: string): void {
  for (const profile of b.rows('Profile')) {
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

export interface InstallGrants {
  fields: readonly FieldGrant[];
  objects: readonly ObjectGrant[];
}

export function addPackageGrants(b: SetupBuilder, { fields, objects }: InstallGrants, install: InstallKind = 'all'): void {
  if (!fields.length && !objects.length) return;
  const listed = new Set(b.rows('FieldPermissions').map((r) => `${r.ParentId} ${r.Field}`.toLowerCase()));
  const licenses = new Map(b.rows('UserLicense').map((l) => [l.Id, String(l.Name)]));
  const profiles = new Map(b.rows('Profile').map((p) => [p.Id, p]));
  for (const set of b.rows('PermissionSet').filter((s) => s.IsOwnedByProfile)) {
    const profile = profiles.get(set.ProfileId!);
    for (const { profile: name, ...row } of objects) if (name === profile?.Name) b.add('ObjectPermissions', { Id: b.idOf('110'), ParentId: set.Id!, ...row });
    if (!(install === 'admins' ? profile?.Name === 'System Administrator' : takesPackageGrants(licenses.get(profile?.UserLicenseId!)))) continue;
    for (const grant of fields) if (!listed.has(`${set.Id} ${grant.Field}`.toLowerCase())) b.add('FieldPermissions', { Id: b.idOf('01k'), ParentId: set.Id!, ...grant });
  }
}

export function rowNamed(b: SetupBuilder, sobject: string, key: string, name: string, namespace: string | null): Row | undefined {
  const rows = b.rows(sobject);
  const hit = (own: string, ns: string | null) => rows.find((r) => String(r[key]).toLowerCase() === own.toLowerCase() && (r.NamespacePrefix ?? null) === ns);
  const at = name.indexOf('__');
  const qualified = at > 0 ? hit(name.slice(at + 2), name.slice(0, at)) : undefined;
  return qualified ?? hit(name, namespace) ?? hit(name, null) ?? rows.find((r) => String(r[key]).toLowerCase() === name.toLowerCase());
}

const nameOf = (file: SourceFile): string => decodeURIComponent(file.name);
const enabled = (root: XmlNode, block: string, child: string): string[] => childEntries(root, block).flatMap((e) => (e.enabled === 'true' && e[child] ? [e[child]!] : []));

export function addCustomPermissions(b: SetupBuilder, files: LayeredFile[]): void {
  for (const { file, namespace } of files.filter((f) => f.kind === 'customPermission')) {
    const name = nameOf(file);
    const root = file.xml();
    b.add('CustomPermission', {
      Id: b.idOf('0CP'),
      DeveloperName: name,
      MasterLabel: childText(root, 'label')?.trim() ?? name,
      NamespacePrefix: namespace,
      Language: 'en_US',
      IsLicensed: false,
      Description: childText(root, 'description')?.trim() ?? null,
    });
  }
}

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
    const root = file.xml();
    addGrantRows(b, set, {
      userPermissions: childEntries(root, 'userPermissions'),
      objectPermissions: childEntries(root, 'objectPermissions'),
      fieldPermissions: childEntries(root, 'fieldPermissions'),
    });
  }
}

interface Grants {
  userPermissions: Record<string, string>[];
  objectPermissions: Record<string, string>[];
  fieldPermissions: Record<string, string>[];
}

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

function permissionNamed(b: SetupBuilder, name: string, namespace: string | null): Row | undefined {
  const [ns, own] = name.includes('__') ? [name.slice(0, name.indexOf('__')), name.slice(name.indexOf('__') + 2)] : [namespace, name];
  const hit = (n: string | null) => b.rows('CustomPermission').find((r) => String(r.DeveloperName).toLowerCase() === own.toLowerCase() && (r.NamespacePrefix ?? null) === n);
  return hit(ns ?? null) ?? hit(null);
}

export function addGrants(b: SetupBuilder, files: LayeredFile[], classIds: ReadonlyMap<string, string>): void {
  const grants = new Map<string, Row[]>();
  for (const { file, kind, namespace } of files) {
    const muting = kind === 'mutingPermissionSet';
    if (!muting && kind !== 'permissionSet') continue;
    const set = muting ? rowNamed(b, 'MutingPermissionSet', 'DeveloperName', nameOf(file), namespace) : rowNamed(b, 'PermissionSet', 'Name', nameOf(file), namespace);
    if (!set) continue;
    const root = file.xml();
    const rows: Row[] = [];
    for (const name of enabled(root, 'customPermissions', 'name')) {
      const permission = permissionNamed(b, name, namespace);
      if (permission) rows.push({ Id: b.idOf('0J0'), ParentId: set.Id!, SetupEntityId: permission.Id!, SetupEntityType: 'CustomPermission' });
    }
    for (const name of muting ? [] : enabled(root, 'classAccesses', 'apexClass')) {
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
    const root = file.xml();
    const componentsNamed = (tagName: string, sobject: string, key: string): Row[] =>
      childrenNamed(root, tagName).flatMap((c): Row[] => {
        const found = rowNamed(b, sobject, key, c.text.trim(), namespace);
        return found ? [found] : [];
      });
    const members = componentsNamed('permissionSets', 'PermissionSet', 'Name');
    const muting = componentsNamed('mutingPermissionSets', 'MutingPermissionSet', 'DeveloperName');
    const muted = new Set(muting.flatMap((m) => (grants.get(String(m.Id)) ?? []).map((row) => row.SetupEntityId)));
    for (const set of [...members, ...muting]) b.add('PermissionSetGroupComponent', { Id: b.idOf('0PM'), PermissionSetGroupId: group.Id!, PermissionSetId: set.Id! });
    for (const member of members) {
      for (const row of grants.get(String(member.Id)) ?? []) if (!muted.has(row.SetupEntityId!)) b.add('SetupEntityAccess', { ...row, Id: b.idOf('0J0'), ParentId: own.Id! });
    }
  }
}
