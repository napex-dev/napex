import { boolean, newSObject, setField, sobjectOf, string, type SObjectDescribe, type Value } from '@napex/apex-model';
import { describe, expect, it } from 'vitest';
import { createOrgRun, RUNNING_USER_ID } from '../records/index.ts';
import { accessView, type Caller, inMode, keepsField, keepsObject } from './index.ts';
import { fakeOrgHost } from '../../test/org-host.ts';

const ME = '005000000000001AAA';
const OTHER = '005000000000002AAA';
type Row = Record<string, string | boolean>;

const PROFILE = { Id: '00e1', Name: 'Sb Restricted' };
const USER = { Id: ME, ProfileId: PROFILE.Id };
const PROFILE_SET = { Id: '0PSprofile', ProfileId: PROFILE.Id, Description: 'Profile defined in source' };
const CP = { Id: '0CP1', DeveloperName: 'Sb_Perm' };
const MEMBER = { Id: '0PSmember', Name: 'Member' };
const GROUP = { Id: '0PG1', DeveloperName: 'Group' };
const GROUP_SET = { Id: '0PSgroup', PermissionSetGroupId: GROUP.Id };
const MUTING = '0QM1';

const field = (name: string, extra: object = {}) => ({ name, type: 'string', nillable: true, createable: true, updateable: true, ...extra }) as unknown as SObjectDescribe['fields'][number];
const secret = field('Secret__c', { custom: true });
const thing = { name: 'Thing__c', sharingModel: 'Private', fields: [field('Id'), secret] } as unknown as SObjectDescribe;

const value = (v: string | boolean): Value => (typeof v === 'boolean' ? boolean(v) : string(v));
const fields = (r: Row) => new Map(Object.entries(r).map(([name, v]) => [name.toLowerCase(), { name, value: value(v) }]));

const caller: Caller = { loc: { file: 'test', line: 1, col: 1 } as Caller['loc'], classSharing: () => 'with', callerApiVersion: () => undefined, equals: (a, b) => a === b };

function orgOf(rows: Record<string, Row[]>) {
  const describes = new Map<string, SObjectDescribe>([['Thing__c', thing]]);
  const sobject = (name: string) => describes.get(name) ?? (describes.set(name, { name, fields: [] } as unknown as SObjectDescribe), describes.get(name)!);
  const seed = Object.entries({ Profile: [PROFILE], User: [USER], PermissionSet: [PROFILE_SET, MEMBER, GROUP_SET], CustomPermission: [CP], ...rows }).flatMap(([name, list]) =>
    list.map((r) => ({ sobject: name, id: String(r.Id), fields: Object.entries(r).map(([k, v]) => ({ name: k, value: value(v) })) })),
  );
  const run = createOrgRun(fakeOrgHost({ sobject, sobjectNames: () => [...describes.keys()], orgData: () => seed, user: () => ({ id: ME, timeZone: 'GMT', locale: 'en_US' }) }));
  return { run, sobject, view: () => accessView(run, caller) };
}

const assignment = (more: Row): Row => ({ Id: '0Pa1', AssigneeId: ME, ...more });
const component = (set: string, n = 1): Row => ({ Id: `0PM${n}`, PermissionSetGroupId: GROUP.Id, PermissionSetId: set });
const grant = (parent: string, type = 'CustomPermission', n = 1): Row => ({ Id: `0J0${n}`, ParentId: parent, SetupEntityId: CP.Id, SetupEntityType: type });
const objectRead = (parent: string, more: Row = {}, n = 1): Row => ({ Id: `110${n}`, ParentId: parent, SobjectType: 'Thing__c', PermissionsRead: true, ...more });

describe('custom permissions', () => {
  it('come from a set assigned to the user', () => {
    const org = orgOf({ PermissionSetAssignment: [assignment({ PermissionSetId: MEMBER.Id })], SetupEntityAccess: [grant(MEMBER.Id)] });
    expect(org.view().hasCustomPermission('sb_perm')).toBe(true);
    expect(org.view().hasCustomPermission('Other')).toBe(false);
  });

  it('come from the members of a group assigned with no set of its own named (--assign-psg)', () => {
    const org = orgOf({
      PermissionSetAssignment: [assignment({ PermissionSetGroupId: GROUP.Id })],
      PermissionSetGroupComponent: [component(MEMBER.Id)],
      SetupEntityAccess: [grant(MEMBER.Id)],
    });
    expect(org.view().hasCustomPermission('Sb_Perm')).toBe(true);
  });

  it('are muted when a muting set of the group lists the permission', () => {
    const org = orgOf({
      PermissionSetAssignment: [assignment({ PermissionSetGroupId: GROUP.Id, PermissionSetId: GROUP_SET.Id })],
      PermissionSetGroupComponent: [component(MEMBER.Id), component(MUTING, 2)],
      SetupEntityAccess: [grant(MEMBER.Id), grant(MUTING, 'CustomPermission', 2)],
    });
    expect(org.view().hasCustomPermission('Sb_Perm')).toBe(false);
  });

  it('are held through a set the user also holds directly, whatever a group mutes', () => {
    const org = orgOf({
      PermissionSetAssignment: [assignment({ PermissionSetGroupId: GROUP.Id }), { Id: '0Pa2', AssigneeId: ME, PermissionSetId: MEMBER.Id }],
      PermissionSetGroupComponent: [component(MEMBER.Id), component(MUTING, 2)],
      SetupEntityAccess: [grant(MEMBER.Id), grant(MUTING, 'CustomPermission', 2)],
    });
    expect(org.view().hasCustomPermission('Sb_Perm')).toBe(true);
  });
});

describe('object, field and record access', () => {
  const thingRow = { Id: 'a001', OwnerId: OTHER };
  const muted = () =>
    orgOf({
      PermissionSetAssignment: [assignment({ PermissionSetGroupId: GROUP.Id })],
      PermissionSetGroupComponent: [component(MEMBER.Id), component(MUTING, 2)],
      ObjectPermissions: [objectRead(MEMBER.Id, { PermissionsViewAllRecords: true, PermissionsCreate: true }), objectRead(MUTING, { PermissionsViewAllRecords: true }, 2)],
      Thing__c: [thingRow],
    });

  it('a muting set takes away what it lists, and View All on the records with it', () => {
    const org = muted();
    const view = org.view();
    expect([view.canObject(thing, 'read'), view.canObject(thing, 'create')]).toEqual([false, true]);
    expect(view.readable(thing, [...org.run.store.records.rowsOf(thing)])).toEqual([]);
    expect(view.recordAccess('a001')).toMatchObject({ read: false, edit: false });
  });

  it('see object permissions granted after the first check of the run', () => {
    const org = orgOf({ PermissionSetAssignment: [assignment({ PermissionSetId: MEMBER.Id })] });
    expect(org.view().canObject(thing, 'read')).toBe(false);
    org.run.store.records.insert(org.sobject('ObjectPermissions'), fields(objectRead(MEMBER.Id)), { id: '1109' });
    expect(org.view().canObject(thing, 'read')).toBe(true);
  });

  it('see an assignment made mid-run in the next view', () => {
    const org = orgOf({ ObjectPermissions: [objectRead(MEMBER.Id, { PermissionsViewAllRecords: true })], Thing__c: [thingRow], SetupEntityAccess: [grant(MEMBER.Id)] });
    const rows = () => org.run.store.records.rowsOf(thing);
    const ask = () => [org.view().canObject(thing, 'read'), org.view().readable(thing, [...rows()]).length, org.view().hasCustomPermission('Sb_Perm')];
    expect(ask()).toEqual([false, 0, false]);
    const id = org.run.store.records.insert(org.sobject('PermissionSetAssignment'), fields(assignment({ PermissionSetId: MEMBER.Id })), { id: '0Pa9' });
    expect(ask()).toEqual([true, 1, true]);
    org.run.store.records.delete(id);
    expect(ask()).toEqual([false, 0, false]);
  });

  const member = (rows: Record<string, Row[]>) => orgOf({ PermissionSetAssignment: [assignment({ PermissionSetId: MEMBER.Id })], ...rows });
  const fieldGrant = (edit: boolean): Row => ({ Id: '01k1', ParentId: MEMBER.Id, Field: 'Thing__c.Secret__c', PermissionsRead: true, PermissionsEdit: edit });

  it('a field is read or edited as a held set grants it, and not at all in no set', () => {
    const ask = (grants: Row[]) => {
      const view = member({ FieldPermissions: grants }).view();
      return [view.canField(thing, secret, 'read'), view.canField(thing, secret, 'edit')];
    };
    expect(ask([])).toEqual([false, false]);
    expect(ask([fieldGrant(false)])).toEqual([true, false]);
    expect(ask([fieldGrant(true)])).toEqual([true, true]);
  });

  it('a field is written by a create or an update only where the schema offers it and the user may edit it', () => {
    const insertOnly = field('Secret__c', { custom: true, updateable: false });
    const view = member({ FieldPermissions: [fieldGrant(true)] }).view();
    expect([view.writable(thing, insertOnly, 'create'), view.writable(thing, insertOnly, 'update')]).toEqual([true, false]);
    expect(member({ FieldPermissions: [fieldGrant(false)] }).view().writable(thing, insertOnly, 'create')).toBe(false);
  });

  it('system mode checks no permission of the user', () => {
    const org = member({});
    expect(inMode(org.run, 'system', () => org.view().canField(thing, secret, 'edit'))).toBe(true);
    expect(org.view().canField(thing, secret, 'edit')).toBe(false);
  });

  it('a record of another user is theirs to share: owner, share row and View All', () => {
    const own = member({ ObjectPermissions: [objectRead(MEMBER.Id, { PermissionsEdit: true, PermissionsDelete: true })], Thing__c: [{ Id: 'a001', OwnerId: ME }, { Id: 'a002', OwnerId: OTHER }] });
    expect(own.view().readable(thing, [...own.run.store.records.rowsOf(thing)]).map((r) => r.id)).toEqual(['a001']);
    expect(own.view().recordAccess('a001')).toEqual({ read: true, edit: true, delete: true, transfer: true, all: true });
    expect(own.view().recordAccess('a002')).toEqual({ read: false, edit: false, delete: false, transfer: false, all: false });
  });

  it('refuses the save of a row the user may not see, by object, record and field', () => {
    const org = member({ ObjectPermissions: [objectRead(MEMBER.Id, { PermissionsEdit: true })], Thing__c: [thingRow] });
    const row = (values: Row) => {
      const made = newSObject(thing);
      for (const [name, v] of Object.entries(values)) setField(sobjectOf(made)!, field(name), value(v));
      return made;
    };
    expect(org.view().saveCheck({ verb: 'delete', allOrNone: true })!(row({ Id: 'a001' }))).toMatchObject({ code: 'DELETE_FAILED', thrown: { type: 'System.TypeException' } });
    expect(org.view().saveCheck({ verb: 'update', allOrNone: true })!(row({ Id: 'a001' }))).toMatchObject({ code: 'INSUFFICIENT_ACCESS_ON_CROSS_REFERENCE_ENTITY' });
    expect(org.view().saveCheck({ verb: 'insert', allOrNone: true })).toBeDefined();
    expect(inMode(org.run, 'system', () => org.view().saveCheck({ verb: 'insert', allOrNone: true }))).toBeUndefined();
  });
});

describe('record types', () => {
  const types = (...names: string[]) => [{ developerName: 'Master', name: 'Master', master: true, active: true }, ...names.map((n) => ({ developerName: n, name: n, active: true }))];
  const typed = (access: object) => ({ name: 'Typed__c', fields: [], recordTypes: types('One', 'Two'), recordTypeAccess: { source: ['one', 'two'], profiles: {}, permissionSets: {}, configured: [], ...access } }) as unknown as SObjectDescribe;
  const granting = { permissionSets: { member: ['one'] } };
  const assigned = { PermissionSetAssignment: [assignment({ PermissionSetId: MEMBER.Id })] };
  const profiled = (Name: string) => orgOf({ Profile: [{ ...PROFILE, Name }] });
  const offered = (org: ReturnType<typeof orgOf>, d: SObjectDescribe) =>
    org.view().recordTypes(d).recordTypes!.map((r) => `${r.developerName}${r.unassigned ? ' unassigned' : ''}${r.unstated ? ' unstated' : ''}${r.default ? ' default' : ''}`);
  const admin = { profiles: { 'System Administrator': { default: 'two', visible: ['two'] } } };
  const administrator = (Id = ME) => orgOf({ Profile: [{ ...PROFILE, Name: 'System Administrator' }], User: [{ ...USER, Id }] });

  it('are those a System Administrator’s profile lists, with its default', () => {
    expect(offered(administrator(), typed(admin))).toEqual(['Master', 'One unassigned', 'Two default']);
  });

  it('are unstated for an administrator where the source assigns none at all', () => {
    expect(offered(administrator(), typed({}))).toEqual(['Master default', 'One unstated', 'Two unstated']);
  });

  const running = () => {
    const org = administrator(RUNNING_USER_ID);
    org.run.user.runAs.push(RUNNING_USER_ID);
    return org;
  };

  it('are also those of the sets the project assigns to its own user, and to no other', () => {
    const d = typed({ ...admin, ...granting, configured: ['Member'] });
    expect(offered(running(), d)).toEqual(['Master', 'One', 'Two default']);
    expect(offered(administrator(), d)).toEqual(['Master', 'One unassigned', 'Two default']);
  });

  it('gain what the running user assigns itself only in the next transaction (cases dml/908, tests/Tst_GrantedRecordType)', () => {
    const d = typed({ ...admin, ...granting });
    const org = running();
    org.run.store.records.insert(org.sobject('PermissionSetAssignment'), fields({ AssigneeId: RUNNING_USER_ID, PermissionSetId: MEMBER.Id }), { id: '0Pa000000000009AAA' });
    expect(offered(org, d)).toContain('One unassigned');
    const next = org.run.carry(org.run.host);
    next.user.runAs.push(RUNNING_USER_ID);
    expect(accessView(next, caller).recordTypes(d).recordTypes!.map((r) => !!r.unassigned)).toEqual([false, false, false]);
  });

  it('are what a profile and the held sets make visible, with the profile’s default', () => {
    const d = typed({ ...granting, profiles: { 'Sb Restricted': { default: 'two', visible: ['two'] } } });
    expect(offered(orgOf({}), d)).toEqual(['Master', 'One unassigned', 'Two default']);
    expect(offered(orgOf(assigned), d)).toEqual(['Master', 'One', 'Two default']);
  });

  it('are none from a standard profile the source does not state, and a Gap from any other', () => {
    expect(offered(profiled('Standard Platform User'), typed({}))).toEqual(['Master default', 'One unassigned', 'Two unassigned']);
    expect(() => offered(profiled('Sb Restricted'), typed({}))).toThrow('the record types of Typed__c for a user of the Sb Restricted profile');
  });
});

describe('what stripInaccessible keeps', () => {
  it('keeps no field that the access type cannot write, whatever the user may do', () => {
    const org = orgOf({ ObjectPermissions: [objectRead(PROFILE_SET.Id)] });
    const stamp = field('Stamp__c', { custom: true, createable: false });
    expect(keepsObject(org.view(), 'READABLE', thing)).toBe(true);
    expect(keepsObject(org.view(), 'UPSERTABLE', thing)).toBe(false);
    expect(keepsField(org.view(), 'CREATABLE', thing, stamp)).toBe(false);
  });
});
describe('a file the user does not own', () => {
  const file = (name: string) => ({ name, fields: [] }) as unknown as SObjectDescribe;
  const rows = (entity: string) => ({ ContentDocument: [{ Id: '069a', OwnerId: OTHER }], ContentDocumentLink: [{ Id: '06Aa', ContentDocumentId: '069a', LinkedEntityId: entity, ShareType: 'V' }] });
  const read = (entity: string) => {
    const org = orgOf(rows(entity));
    const document = file('ContentDocument');
    return org.view().readable(document, [...org.run.store.records.rowsOf(org.sobject('ContentDocument'))]);
  };

  it('is read through a link to the user, and a link to a group is a Gap', () => {
    expect(read(ME)).toHaveLength(1);
    expect(read(OTHER)).toHaveLength(0);
    expect(() => read('0F9000000000001AAA')).toThrow('a file shared with a group or a library');
  });
});
