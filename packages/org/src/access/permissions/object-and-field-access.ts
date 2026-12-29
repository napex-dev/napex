// Object and field permissions: who may read, create, edit and delete an object and read or edit a field, from what the held sets grant (docs/explanation/design/access.md, cases tests/Tst_FieldAccess, Tst_UserModeAccess).

import { customFieldTakesPermissions } from './permissionable-fields.ts';
import { isInstalledPackageField, licenseIsRecorded } from './package-grants.ts';
import { heldBy } from './held-sets.ts';
import { NotImplementedError, relationshipType, type FieldDescribe, type SObjectDescribe, type SourceLoc } from '@napex/apex-model';
import { strictMode, systemMode } from '../access-mode.ts';
import { BUILT_IN_OBJECTS, OPENED_BY, builtInProfile, type BuiltInProfile } from './builtin-profiles.ts';
import { hasRecordedLookups, needsPermission } from './standard-lookups.ts';
import { flag, type Held, type Route } from './held-sets.ts';
import { atContextStart, type OrgRun, rowsNamed, type StoredRecord, stringField as text } from '../../records/index.ts';

export type ObjectOp = 'read' | 'create' | 'edit' | 'delete';
export type FieldOp = 'read' | 'edit';

interface SetGrants {
  objects: Map<string, { read: boolean; create: boolean; edit: boolean; delete: boolean; viewAll: boolean; modifyAll: boolean }>;
  fields: Map<string, { read: boolean; edit: boolean }>;
}

interface Index {
  sets: Map<string, SetGrants>;
  permissioned: Set<string>;
  listing: Set<string>;
}
function indexOf(run: OrgRun): Index {
  const rows = [rowsNamed(run, 'FieldPermissions'), rowsNamed(run, 'ObjectPermissions'), rowsNamed(run, 'PermissionSet')] as const;
  const held = MADE.get(rows[0]);
  if (held && held.objects === rows[1] && held.permissionSets === rows[2]) return held.index;
  const [fieldRows, objects, permissionSets] = rows;
  const sets = new Map<string, SetGrants>();
  const grantsOf = (id: string): SetGrants => sets.get(id) ?? (sets.set(id, { objects: new Map(), fields: new Map() }), sets.get(id)!);
  const permissioned = new Set<string>();
  const listing = new Set<string>();
  const listedOnly = new Set(permissionSets.filter((s) => flag(s, 'IsOwnedByProfile') && !flag(s, 'IsCustom') && text(s, 'Description') !== SOURCE_PROFILE).map((s) => s.id));
  for (const r of objects) {
    const parent = text(r, 'ParentId');
    const object = text(r, 'SobjectType');
    if (!parent || !object || listedOnly.has(parent)) continue;
    listing.add(parent);
    grantsOf(parent).objects.set(object.toLowerCase(), {
      read: flag(r, 'PermissionsRead'),
      create: flag(r, 'PermissionsCreate'),
      edit: flag(r, 'PermissionsEdit'),
      delete: flag(r, 'PermissionsDelete'),
      viewAll: flag(r, 'PermissionsViewAllRecords'),
      modifyAll: flag(r, 'PermissionsModifyAllRecords'),
    });
  }
  for (const r of fieldRows) {
    const parent = text(r, 'ParentId');
    const field = text(r, 'Field');
    if (!parent || !field) continue;
    grantsOf(parent).fields.set(field.toLowerCase(), { read: flag(r, 'PermissionsRead'), edit: flag(r, 'PermissionsEdit') });
    if (isPackaged(run, field)) continue;
    listing.add(parent);
    permissioned.add(field.toLowerCase());
  }
  const index = { sets, permissioned, listing };
  MADE.set(fieldRows, { objects, permissionSets, index });
  return index;
}

function isPackaged(run: OrgRun, qualified: string): boolean {
  const [object, field] = qualified.split('.');
  return !!field && isInstalledPackageField(run.host.sobject(object!), field);
}

const MADE = new WeakMap<readonly StoredRecord[], { objects: readonly StoredRecord[]; permissionSets: readonly StoredRecord[]; index: Index }>();

export const SOURCE_PROFILE = 'Profile defined in source';
export const BUILT_IN_PROFILE_SET = 'Built-in profile';

const NO_ACCESS_PROFILES = /^Minimum Access/i;

type ObjectGrant = SetGrants['objects'] extends Map<string, infer G> ? G : never;

function objectGrant(index: Index, route: Route, object: string): ObjectGrant | undefined {
  const g = index.sets.get(route.id)?.objects.get(object);
  if (!g || !route.muting.length) return g;
  const out = { ...g };
  for (const m of route.muting) {
    const x = index.sets.get(m)?.objects.get(object);
    if (!x) continue;
    for (const key of ['read', 'create', 'edit', 'delete', 'viewAll', 'modifyAll'] as const) if (x[key]) out[key] = false;
  }
  return out;
}

function fieldGrant(index: Pick<Index, 'sets'>, route: Route, field: string): { read: boolean; edit: boolean } | undefined {
  const g = index.sets.get(route.id)?.fields.get(field);
  if (!g || !route.muting.length) return g;
  const out = { ...g };
  for (const m of route.muting) {
    const x = index.sets.get(m)?.fields.get(field);
    if (!x) continue;
    if (x.read) out.read = false;
    if (x.edit) out.edit = false;
  }
  return out;
}

export interface Restriction {
  held: Held;
  modifyAll: boolean;
  admin: boolean;
  builtIn: BuiltInProfile | null;
  packageFieldsOnly?: true;
}

export function restrictionOf(run: OrgRun, held: Held): Restriction | null {
  const { profile } = held;
  if (!profile) return null;
  const admin = profile.name === 'System Administrator';
  const own = rowsNamed(run, 'PermissionSet').find((s) => text(s, 'ProfileId') === profile.id && ((admin && text(s, 'Description') !== BUILT_IN_PROFILE_SET) || text(s, 'Description') === SOURCE_PROFILE || indexOf(run).listing.has(s.id)));
  const builtIn = own || admin ? null : builtInProfile(profile.name);
  if (!own && !admin && !builtIn) return null;
  if (admin && !own) return ofPackageFields(run, held);
  return { held, modifyAll: held.rows.some((s) => flag(s, 'PermissionsModifyAllData')), admin, builtIn };
}

function ofPackageFields(run: OrgRun, held: Held): Restriction | null {
  const { sets } = indexOf(run);
  const installed = held.rows.some((s) => flag(s, 'IsOwnedByProfile') && [...(sets.get(s.id)?.fields.keys() ?? [])].some((field) => isPackaged(run, field)));
  return installed ? { held, modifyAll: held.rows.some((s) => flag(s, 'PermissionsModifyAllData')), admin: true, builtIn: null, packageFieldsOnly: true } : null;
}

export function recordGrants(run: OrgRun, d: SObjectDescribe, held: Held): { viewAll: boolean; modifyAll: boolean } {
  const index = indexOf(run);
  let viewAll = false;
  let modifyAll = false;
  for (const route of held.routes) {
    const g = objectGrant(index, route, d.name.toLowerCase());
    if (!g) continue;
    modifyAll ||= g.modifyAll;
    viewAll ||= g.viewAll || g.modifyAll;
  }
  return { viewAll, modifyAll };
}

const STANDARD_OBJECTS = new Set([
  'account', 'contact', 'opportunity', 'lead', 'case', 'campaign', 'contract', 'order', 'asset', 'product2', 'pricebook2', 'quote', 'solution',
]);

const SOURCE_SETUP: ReadonlySet<string> = new Set(['user', 'profile', 'task', 'event']);

function checked(d: SObjectDescribe, builtIn: BuiltInProfile | null): boolean {
  if (/__c$/i.test(d.name)) return !d.customSetting || !!builtIn;
  const name = d.name.toLowerCase();
  return STANDARD_OBJECTS.has(name) || !!builtIn?.objects.has(name);
}

const isOptionalActivityPicklist = (d: SObjectDescribe, f: FieldDescribe): boolean => (d.name === 'Task' || d.name === 'Event') && f.type === 'picklist' && !!f.nillable && !!(f.createable || f.updateable);

const mayBeChecked = (d: SObjectDescribe): boolean => /__c$/i.test(d.name) || STANDARD_OBJECTS.has(d.name.toLowerCase()) || BUILT_IN_OBJECTS.has(d.name.toLowerCase());

function builtInGrants(loc: SourceLoc, builtIn: BuiltInProfile, held: readonly StoredRecord[], d: SObjectDescribe, op: ObjectOp): boolean {
  if (/__c$/i.test(d.name)) return false;
  const name = d.name.toLowerCase();
  const grant = builtIn.objects.get(name);
  if (!grant && builtIn.gapUnlisted) throw new NotImplementedError(`the ${builtIn.name} profile's access to ${d.name}`, loc);
  if (grant?.[op]) return true;
  const opener = OPENED_BY.get(name);
  return !!grant?.read && !!opener && held.some((s) => flag(s, opener));
}

export function canObject(run: OrgRun, loc: SourceLoc, restriction: () => Restriction | null, d: SObjectDescribe, op: ObjectOp): boolean {
  if (systemMode(run) || !mayBeChecked(d)) return true;
  return permits(run, loc, restriction(), d, op);
}

function sourceSetupGrant(held: readonly StoredRecord[], d: SObjectDescribe, op: ObjectOp): boolean | undefined {
  const name = d.name.toLowerCase();
  if (name === 'user') return op !== 'delete';
  if (name === 'profile') return op === 'read' && held.some((s) => flag(s, 'PermissionsViewSetup'));
  const opener = OPENED_BY.get(name);
  if (!opener) return undefined;
  return op === 'read' || held.some((s) => flag(s, opener));
}

export function grantsEvent(run: OrgRun, mine: Restriction | null, d: SObjectDescribe, op: 'read' | 'create'): boolean {
  if (!mine || mine.modifyAll || mine.admin) return true;
  const index = indexOf(run);
  return mine.held.routes.some((route) => {
    const g = objectGrant(index, route, d.name.toLowerCase());
    return !!g && (g.modifyAll || g[op]);
  });
}

export function permits(run: OrgRun, loc: SourceLoc, mine: Restriction | null, d: SObjectDescribe, op: ObjectOp): boolean {
  if (!mayBeChecked(d) || (!checked(d, mine?.builtIn ?? null) && !(mine && !mine.builtIn && SOURCE_SETUP.has(d.name.toLowerCase())))) return true;
  if (!mine || mine.modifyAll || mine.admin) return true;
  if (op === 'read' && mine.held.rows.some((s) => flag(s, 'PermissionsViewAllData'))) return true;
  const setup = mine.builtIn ? undefined : sourceSetupGrant(mine.held.rows, d, op);
  if (setup !== undefined) return setup;
  if (mine.builtIn && builtInGrants(loc, mine.builtIn, mine.held.rows, d, op)) return true;
  const index = indexOf(run);
  return mine.held.routes.some((route) => {
    const g = objectGrant(index, route, d.name.toLowerCase());
    return !!g && (g.modifyAll || (op === 'read' ? g.read || g.viewAll : g[op]));
  });
}

function permissionable(run: OrgRun, d: SObjectDescribe, f: FieldDescribe, mine: Restriction | null): boolean {
  if (!checked(d, mine?.builtIn ?? null)) return false;
  if (/__c$/i.test(f.name)) return customFieldTakesPermissions(f);
  const { permissioned } = indexOf(run);
  if (permissioned.has(`${d.name}.${f.name}`.toLowerCase())) return true;
  if (NO_ACCESS_PROFILES.test(mine?.held.profile?.name ?? '') && (isOptionalActivityPicklist(d, f) || (STANDARD_OBJECTS.has(d.name.toLowerCase()) && !!f.nillable && f.type !== 'reference' && !!(f.createable || f.updateable)))) return true;
  const prefix = `${d.name}.`.toLowerCase();
  return !/__c$/i.test(d.name) && !!f.nillable && f.type !== 'reference' && !!(f.createable || f.updateable) && [...permissioned].some((p) => p.startsWith(prefix));
}

function listedForProfile(run: OrgRun, mine: Restriction, field: string, standardFields: boolean): boolean {
  const { sets } = indexOf(run);
  const own = new Set(mine.held.rows.filter((s) => flag(s, 'IsOwnedByProfile')).map((s) => s.id));
  return mine.held.routes.some((route) => (!standardFields || own.has(route.id)) && sets.get(route.id)?.fields.has(field));
}

export function canField(run: OrgRun, loc: SourceLoc, restriction: () => Restriction | null, d: SObjectDescribe, f: FieldDescribe, op: FieldOp, explicit: boolean): boolean {
  if (systemMode(run)) return true;
  const mine = restriction();
  if (mine?.admin && (!/__c$/i.test(f.name) || !(explicit || strictMode(run)))) return true;
  const packaged = isInstalledPackageField(d, f.name);
  if (mine?.packageFieldsOnly && !packaged) return true;
  if (mine && packaged && !canObject(run, loc, restriction, d, 'read')) return false;
  if (mine && grantChanged(run, mine, `${d.name}.${f.name}`.toLowerCase(), op)) throw new NotImplementedError(`the running user's field permissions on ${d.name}.${f.name} after they changed in the same transaction or runAs block`, loc);
  if (mine?.admin && op === 'edit' && readsOnly(run, mine, d, f)) throw new NotImplementedError(`whether an administrator may edit ${d.name}.${f.name}, which their sets only read`, loc);
  const lookup = mine && NO_ACCESS_PROFILES.test(mine.held.profile?.name ?? '') ? standardLookup(run, loc, restriction, d, f, op) : undefined;
  if (lookup === 'closed') return false;
  if (lookup === 'granted') return granted(run, mine!, d, f, op);
  const builtIn = mine?.builtIn ?? null;
  if (builtIn && !(!builtIn.standardFields && isOptionalActivityPicklist(d, f)) && !/__c$/i.test(f.name) && !/__c$/i.test(d.name) && !listedForProfile(run, mine!, `${d.name}.${f.name}`.toLowerCase(), builtIn.standardFields)) {
    if (builtIn.standardFields ? checked(d, builtIn) : builtIn.objects.has(d.name.toLowerCase())) return canObject(run, loc, restriction, d, op);
  }
  if (!permissionable(run, d, f, mine)) return !checked(d, builtIn) || (op === 'read' ? canObject(run, loc, restriction, d, 'read') : canObject(run, loc, restriction, d, 'create') || canObject(run, loc, restriction, d, 'edit'));

  if (mine && packaged && !listed(run, mine, d, f)) refuseUnrecordedInstall(run, loc, mine, d, f);
  return !mine || granted(run, mine, d, f, op);
}

const listed = (run: OrgRun, mine: Restriction, d: SObjectDescribe, f: FieldDescribe): boolean => mine.held.routes.some((route) => indexOf(run).sets.get(route.id)?.fields.has(`${d.name}.${f.name}`.toLowerCase()));

function refuseUnrecordedInstall(run: OrgRun, loc: SourceLoc, mine: Restriction, d: SObjectDescribe, f: FieldDescribe): void {
  if (f.autoNumber) throw new NotImplementedError(`the field permissions an install grants on the packaged auto number ${d.name}.${f.name}`, loc);
  const profile = run.store.records.get(mine.held.profile?.id ?? '');
  const license = run.store.records.get((profile && text(profile, 'UserLicenseId')) ?? '');
  const name = (license && text(license, 'Name')) ?? undefined;
  if (!licenseIsRecorded(name)) throw new NotImplementedError(`the field permissions an install grants a profile of the license ${name ?? 'its source names, which the org does not list'}`, loc);
}

function readsOnly(run: OrgRun, mine: Restriction, d: SObjectDescribe, f: FieldDescribe): boolean {
  return !!f.updateable && granted(run, mine, d, f, 'read') && !granted(run, mine, d, f, 'edit');
}

function grantChanged(run: OrgRun, mine: Restriction, field: string, op: FieldOp): boolean {
  const { userId, routes } = mine.held;
  const start = atContextStart(run, () => ({ fields: rowsNamed(run, 'FieldPermissions'), assignments: rowsNamed(run, 'PermissionSetAssignment') }));
  const fields = rowsNamed(run, 'FieldPermissions');
  const assignments = rowsNamed(run, 'PermissionSetAssignment');
  if (start.fields === fields && start.assignments === assignments) return false;
  return grants(indexOf(run), routes, field, op) !== grants({ sets: fieldsBySet(start.fields) }, heldBy(run, userId, start.assignments).routes, field, op);
}

const grants = (index: Pick<Index, 'sets'>, routes: readonly Route[], field: string, op: FieldOp): boolean =>
  routes.some((route) => {
    const g = fieldGrant(index, route, field);
    return !!g && (op === 'read' ? g.read || g.edit : g.edit);
  });

const FIELDS_BY_SET = new WeakMap<readonly StoredRecord[], Index['sets']>();

function fieldsBySet(rows: readonly StoredRecord[]): Index['sets'] {
  let sets = FIELDS_BY_SET.get(rows);
  if (sets) return sets;
  FIELDS_BY_SET.set(rows, (sets = new Map()));
  for (const r of rows) {
    const parent = text(r, 'ParentId');
    const field = text(r, 'Field');
    if (!parent || !field) continue;
    let held = sets.get(parent);
    if (!held) sets.set(parent, (held = { objects: new Map(), fields: new Map() }));
    held.fields.set(field.toLowerCase(), { read: flag(r, 'PermissionsRead'), edit: flag(r, 'PermissionsEdit') });
  }
  return sets;
}

function standardLookup(run: OrgRun, loc: SourceLoc, restriction: () => Restriction | null, d: SObjectDescribe, f: FieldDescribe, op: FieldOp): 'closed' | 'granted' | undefined {
  if (f.type !== 'reference' || f.custom || /__[a-z]+$/i.test(f.name)) return undefined;
  if (!STANDARD_OBJECTS.has(d.name.toLowerCase()) && !hasRecordedLookups(d.name)) return undefined;
  const target = relationshipType(f);
  if (op === 'read' && target !== 'SObject' && !canObject(run, loc, restriction, { name: target, fields: [] }, 'read')) return 'closed';
  const needed = needsPermission(d.name, f.name);
  if (needed === undefined) throw new NotImplementedError(`whether a Minimum Access user may reach ${d.name}.${f.name}`, loc);
  return needed ? 'granted' : undefined;
}

function granted(run: OrgRun, mine: Restriction, d: SObjectDescribe, f: FieldDescribe, op: FieldOp): boolean {
  if (mine.modifyAll && !mine.admin) return true;
  const index = indexOf(run);
  return mine.held.routes.some((route) => {
    const g = fieldGrant(index, route, `${d.name}.${f.name}`.toLowerCase());
    return !!g && (op === 'read' ? g.read || g.edit : g.edit);
  });
}
