// Object and field permissions: who may read, create, edit and delete an object and read or edit a field, from what the held sets grant (docs/explanation/design/access.md, cases tests/Tst_FieldAccess, Tst_UserModeAccess).

import { NotImplementedError, type FieldDescribe, type NativeContext, type SObjectDescribe } from '@napex/plugin-api';
import { strictMode, systemMode } from './access-mode.ts';
import { BUILT_IN_OBJECTS, OPENED_BY, builtInProfile, type BuiltInProfile } from './builtin-profiles.ts';
import { flag, type Held, type Route } from './held-sets.ts';
import { rowsNamed, type StoredRecord } from './org-store.ts';
import { stringField as text } from './order-of-execution/stored-row.ts';

export type ObjectOp = 'read' | 'create' | 'edit' | 'delete';
export type FieldOp = 'read' | 'edit';

interface SetGrants {
  objects: Map<string, { read: boolean; create: boolean; edit: boolean; delete: boolean; viewAll: boolean; modifyAll: boolean }>;
  fields: Map<string, { read: boolean; edit: boolean }>;
}

/** The grants of every permission set by Id, and the fields some set grants (the permissionable standard ones), made once per run from the rows. */
interface Index {
  sets: Map<string, SetGrants>;
  permissioned: Set<string>;
}
const INDEX: object = { name: 'AccessIndex' };

function indexOf(ctx: NativeContext): Index {
  return ctx.runState(INDEX, () => {
    // Runs that left the seed's rows alone read the same lists (record-store.ts), and so share what is made of them.
    const rows = [rowsNamed(ctx, 'FieldPermissions'), rowsNamed(ctx, 'ObjectPermissions'), rowsNamed(ctx, 'PermissionSet')] as const;
    const held = MADE.get(rows[0]);
    if (held && held.objects === rows[1] && held.permissionSets === rows[2]) return held.index;
    const [fieldRows, objects, permissionSets] = rows;
    const sets = new Map<string, SetGrants>();
    const grantsOf = (id: string): SetGrants => sets.get(id) ?? (sets.set(id, { objects: new Map(), fields: new Map() }), sets.get(id)!);
    const permissioned = new Set<string>();
    // The rows of the org's own profiles are for queries (case soql/277): what such a profile may do is the run's built-in grants (builtin-profiles.ts).
    const listedOnly = new Set(permissionSets.filter((s) => flag(s, 'IsOwnedByProfile') && !flag(s, 'IsCustom') && text(s, 'Description') !== SOURCE_PROFILE).map((s) => s.id));
    for (const r of objects) {
      const parent = text(r, 'ParentId');
      const object = text(r, 'SobjectType');
      if (!parent || !object || listedOnly.has(parent)) continue;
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
      permissioned.add(field.toLowerCase());
    }
    const index = { sets, permissioned };
    MADE.set(fieldRows, { objects, permissionSets, index });
    return index;
  });
}

/** The index made last of each list of FieldPermissions rows, with the other lists it was made of. */
const MADE = new WeakMap<readonly StoredRecord[], { objects: readonly StoredRecord[]; permissionSets: readonly StoredRecord[]; index: Index }>();

/** The Description of the permission set of a profile that source defines (setup-permissions.ts in the project package makes it). */
export const SOURCE_PROFILE = 'Profile defined in source';
/** The set of a built-in profile that every run makes (case soql/166): it says nothing of field permissions, so it does not make an administrator restricted. */
const BUILT_IN_PROFILE_SET = 'Built-in profile';

/** Profiles of the org's standard list that have no access of their own: the run knows only that they have none. */
const NO_ACCESS_PROFILES = /^Minimum Access/i;

type ObjectGrant = SetGrants['objects'] extends Map<string, infer G> ? G : never;

/** The grants of a route for one object, less what the muting sets of its group take away (a muting set lists the permissions it mutes). */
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

function fieldGrant(index: Index, route: Route, field: string): { read: boolean; edit: boolean } | undefined {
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

/** What restricts the running user's object and field permissions. */
export interface Restriction {
  held: Held;
  modifyAll: boolean;
  admin: boolean;
  builtIn: BuiltInProfile | null;
}

/** How the held sets restrict the user: `null` when the user is not restricted. */
export function restrictionOf(ctx: NativeContext, held: Held): Restriction | null {
  const { profile } = held;
  if (!profile) return null;
  const admin = profile.name === 'System Administrator';
  // A profile is restricted when source defines it (its set carries the marker, or lists a grant) or it is a built-in one whose grants the run knows (Standard User, Minimum Access). A System Administrator is held to field permissions (docs/explanation/design/access.md) when the org's list gives its profile a set (below).
  const own = rowsNamed(ctx, 'PermissionSet').find((s) => text(s, 'ProfileId') === profile.id && ((admin && text(s, 'Description') !== BUILT_IN_PROFILE_SET) || text(s, 'Description') === SOURCE_PROFILE || indexOf(ctx).sets.has(s.id)));
  const builtIn = own || admin ? null : builtInProfile(profile.name);
  if (!own && !admin && !builtIn) return null;
  // An administrator is held to field permissions only where the run knows them: the profile's set in the org's own list (an export, as the conformance runs have).
  // Source makes no set for the Admin profile: a retrieved profile names only the fields retrieved with it, so an org's tests can pass on fields its source profile leaves out.
  if (admin && !own) return null;
  return { held, modifyAll: held.rows.some((s) => flag(s, 'PermissionsModifyAllData')), admin, builtIn };
}

/** What the held sets grant on the whole of an object: View All and Modify All records. */
export function recordGrants(ctx: NativeContext, d: SObjectDescribe, held: Held): { viewAll: boolean; modifyAll: boolean } {
  const index = indexOf(ctx);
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

/** The standard objects whose access the profiles list; the others are not checked: setup objects (User, Profile), and Task and Event, which user permissions rather than object permissions govern. */
const STANDARD_OBJECTS = new Set([
  'account', 'contact', 'opportunity', 'lead', 'case', 'campaign', 'contract', 'order', 'asset', 'product2', 'pricebook2', 'quote', 'solution',
]);

/**
 * Whether a run checks the object: a custom object, or a standard one the profiles list. Settings, metadata types and events are not permissioned this way,
 * except for a user of a built-in profile, which grants no custom setting and lists its setup objects (case tests/Tst_ProfileObjectAccess).
 */
function checked(d: SObjectDescribe, builtIn: BuiltInProfile | null): boolean {
  if (/__c$/i.test(d.name)) return !d.customSetting || !!builtIn;
  const name = d.name.toLowerCase();
  return STANDARD_OBJECTS.has(name) || !!builtIn?.objects.has(name);
}

/**
 * An optional picklist of Task or Event (Task.Type), which a built-in profile lists though user permissions govern the objects: unlike the Subject, it needs
 * a field permission that Minimum Access has none of (cases tests/Tst_RunAsUnsavedUser, SOQL Lib's userMode and stripInaccessible tests).
 */
const isOptionalActivityPicklist = (d: SObjectDescribe, f: FieldDescribe): boolean => (d.name === 'Task' || d.name === 'Event') && f.type === 'picklist' && !!f.nillable && !!(f.createable || f.updateable);

/** Whether some built-in profile could check the object, so the others skip the lookup of the running user. */
const mayBeChecked = (d: SObjectDescribe): boolean => /__c$/i.test(d.name) || STANDARD_OBJECTS.has(d.name.toLowerCase()) || BUILT_IN_OBJECTS.has(d.name.toLowerCase());

/** What a built-in profile, and the user permissions of the held sets, grant on a standard object it lists; a standard object a recorded profile leaves out raises a Gap. */
function builtInGrants(ctx: NativeContext, builtIn: BuiltInProfile, held: readonly StoredRecord[], d: SObjectDescribe, op: ObjectOp): boolean {
  if (/__c$/i.test(d.name)) return false;
  const name = d.name.toLowerCase();
  const grant = builtIn.objects.get(name);
  if (!grant && builtIn.gapUnlisted) throw new NotImplementedError(`the ${builtIn.name} profile's access to ${d.name}`, ctx.loc);
  if (grant?.[op]) return true;
  const opener = OPENED_BY.get(name);
  return !!grant?.read && !!opener && held.some((s) => flag(s, opener));
}

/** Whether the running user may do `op` on the object. `restriction` is asked only for an object a run can check. */
export function canObject(ctx: NativeContext, restriction: () => Restriction | null, d: SObjectDescribe, op: ObjectOp): boolean {
  if (systemMode(ctx) || !mayBeChecked(d)) return true;
  return permits(ctx, restriction(), d, op);
}

/** Whether the user's profile and sets give `op` on the object, whatever the call's mode (what the platform tells of the user's own access, UserRecordAccess). */
export function permits(ctx: NativeContext, mine: Restriction | null, d: SObjectDescribe, op: ObjectOp): boolean {
  if (!mayBeChecked(d) || !checked(d, mine?.builtIn ?? null)) return true;
  if (!mine || mine.modifyAll || mine.admin) return true;
  // View All Data reads every object, with no object permission (case tests/Tst_PermissionSetKinds); it grants no field permission.
  if (op === 'read' && mine.held.rows.some((s) => flag(s, 'PermissionsViewAllData'))) return true;
  if (mine.builtIn && builtInGrants(ctx, mine.builtIn, mine.held.rows, d, op)) return true;
  const index = indexOf(ctx);
  return mine.held.routes.some((route) => {
    const g = objectGrant(index, route, d.name.toLowerCase());
    return !!g && (g.modifyAll || (op === 'read' ? g.read || g.viewAll : g[op]));
  });
}

/** Whether the field is one the user's permissions decide: a custom field that is not required, or a standard one some set of source lists. */
function permissionable(ctx: NativeContext, d: SObjectDescribe, f: FieldDescribe, mine: Restriction | null): boolean {
  if (!checked(d, mine?.builtIn ?? null)) return false;
  if (/__c$/i.test(f.name)) return (f.nillable === true || f.type === 'boolean') && !f.cascadeDelete && !f.autoNumber;
  const { permissioned } = indexOf(ctx);
  if (permissioned.has(`${d.name}.${f.name}`.toLowerCase())) return true;
  // A Minimum Access user has only what its sets grant: an optional standard field no set lists is not theirs (case tests/Tst_Sharing, Case.Subject).
  // The objects only a built-in profile lists (Task, setup objects) go by the object (case tests/Tst_SharingWith: Task.Subject).
  if (NO_ACCESS_PROFILES.test(mine?.held.profile?.name ?? '') && (isOptionalActivityPicklist(d, f) || (STANDARD_OBJECTS.has(d.name.toLowerCase()) && !!f.nillable && f.type !== 'reference' && !!(f.createable || f.updateable)))) return true;
  // The source lists the fields it grants of this object, so an optional standard field it leaves out is one the user has no access to (case tests/Tst_SoslAccess: Account.Industry).
  const prefix = `${d.name}.`.toLowerCase();
  return !/__c$/i.test(d.name) && !!f.nillable && f.type !== 'reference' && !!(f.createable || f.updateable) && [...permissioned].some((p) => p.startsWith(prefix));
}

/** Whether a set that decides the field for a built-in profile lists it: the profile's own, and for one that reads no standard field of itself, any set the user holds. */
function listedForProfile(ctx: NativeContext, mine: Restriction, field: string, standardFields: boolean): boolean {
  const { sets } = indexOf(ctx);
  const own = new Set(mine.held.rows.filter((s) => flag(s, 'IsOwnedByProfile')).map((s) => s.id));
  return mine.held.routes.some((route) => (!standardFields || own.has(route.id)) && sets.get(route.id)?.fields.has(field));
}

/** Whether the running user may read or edit the field (an object it cannot read has no readable field). */
export function canField(ctx: NativeContext, restriction: () => Restriction | null, d: SObjectDescribe, f: FieldDescribe, op: FieldOp, explicit: boolean): boolean {
  if (systemMode(ctx)) return true;
  const mine = restriction();
  // An administrator has Modify All Data, which opens every object and standard field, but in user mode a custom field needs a field permission like anyone's (case tests/Tst_AdminUserMode).
  // A call with no mode by the run's own administrator checks nothing: the suites' tests pass in the org that way.
  if (mine?.admin && (!/__c$/i.test(f.name) || !(explicit || strictMode(ctx)))) return true;
  const builtIn = mine?.builtIn ?? null;
  // A built-in profile reads and edits the standard fields of what it may read and edit: the Standard User on every object it lists, Minimum Access on Task and the setup objects
  // (case tests/Tst_ProfileObjectAccess: Account.Industry, ApexClass.Body, Task.Subject). A field the profile's own set lists goes by the sets. Another set that
  // lists it, held or not, takes nothing from a Standard User, since a set only adds (case tests/Tst_NpspUnheldFieldGrant); Minimum Access goes by the sets the user holds.
  // The optional fields of Task and Event are the exception for Minimum Access: they need a field permission, which it has none of (case tests/Tst_RunAsUnsavedUser: Task.Type).
  if (builtIn && !(!builtIn.standardFields && isOptionalActivityPicklist(d, f)) && !/__c$/i.test(f.name) && !/__c$/i.test(d.name) && !listedForProfile(ctx, mine!, `${d.name}.${f.name}`.toLowerCase(), builtIn.standardFields)) {
    if (builtIn.standardFields ? checked(d, builtIn) : builtIn.objects.has(d.name.toLowerCase())) return canObject(ctx, restriction, d, op);
  }
  // A field no permission decides (Name, a required field) follows its object: read needs the object's read, a change its create or edit (case tests/Tst_CustomProfile: Account.Name of a read only profile).
  if (!permissionable(ctx, d, f, mine)) return !checked(d, builtIn) || (op === 'read' ? canObject(ctx, restriction, d, 'read') : canObject(ctx, restriction, d, 'create') || canObject(ctx, restriction, d, 'edit'));

  if (!mine || (mine.modifyAll && !mine.admin)) return true;
  const index = indexOf(ctx);
  return mine.held.routes.some((route) => {
    const g = fieldGrant(index, route, `${d.name}.${f.name}`.toLowerCase());
    return !!g && (op === 'read' ? g.read || g.edit : g.edit);
  });
}
