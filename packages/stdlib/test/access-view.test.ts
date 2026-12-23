import { RUN_AS_STATE, boolean, string, type NativeContext, type SObjectDescribe, type Value } from '@napex/plugin-api';
import { describe, expect, it } from 'vitest';
import { nativeContext } from '../../plugin-api/test/org-kit.ts';
import { accessView } from '../src/access-view.ts';
import { orgStore } from '../src/org-store.ts';

// The access view (docs/explanation/design/access.md), over setup records built here: held sets, muting, custom permissions and record access.

const ME = '005000000000001AAA';
type Row = Record<string, string | boolean>;

const PROFILE = { Id: '00e1', Name: 'Sb Restricted' };
const USER = { Id: ME, ProfileId: PROFILE.Id };
const PROFILE_SET = { Id: '0PSprofile', ProfileId: PROFILE.Id, Description: 'Profile defined in source' };
const CP = { Id: '0CP1', DeveloperName: 'Sb_Perm' };
const MEMBER = { Id: '0PSmember', Name: 'Member' };
const GROUP = { Id: '0PG1', DeveloperName: 'Group' };
const GROUP_SET = { Id: '0PSgroup', PermissionSetGroupId: GROUP.Id };
const MUTING = '0QM1';

const thing = { name: 'Thing__c', sharingModel: 'Private', fields: [] } as unknown as SObjectDescribe;

const value = (v: string | boolean): Value => (typeof v === 'boolean' ? boolean(v) : string(v));

function contextOf(rows: Record<string, Row[]>): NativeContext {
  const state = new Map<object, unknown>();
  const describes = new Map<string, SObjectDescribe>([['Thing__c', thing]]);
  const sobject = (name: string) => describes.get(name) ?? (describes.set(name, { name, fields: [] } as unknown as SObjectDescribe), describes.get(name)!);
  const seed = Object.entries({ Profile: [PROFILE], User: [USER], PermissionSet: [PROFILE_SET, MEMBER, GROUP_SET], CustomPermission: [CP], ...rows }).flatMap(([name, list]) =>
    list.map((r) => ({ sobject: name, id: String(r.Id), fields: Object.entries(r).map(([k, v]) => ({ name: k, value: value(v) })) })),
  );
  state.set(RUN_AS_STATE, { users: [ME] });
  return nativeContext({
    sobject,
    orgData: () => seed,
    classSharing: () => 'with',
    runState: <T>(key: object, init: () => T): T => (state.has(key) || state.set(key, init()), state.get(key) as T),
  });
}

const assignment = (more: Row): Row => ({ Id: '0Pa1', AssigneeId: ME, ...more });
const component = (set: string, n = 1): Row => ({ Id: `0PM${n}`, PermissionSetGroupId: GROUP.Id, PermissionSetId: set });
const grant = (parent: string, type = 'CustomPermission', n = 1): Row => ({ Id: `0J0${n}`, ParentId: parent, SetupEntityId: CP.Id, SetupEntityType: type });
const objectRead = (parent: string, more: Row = {}, n = 1): Row => ({ Id: `110${n}`, ParentId: parent, SobjectType: 'Thing__c', PermissionsRead: true, ...more });

describe('custom permissions', () => {
  it('come from a set assigned to the user', () => {
    const ctx = contextOf({ PermissionSetAssignment: [assignment({ PermissionSetId: MEMBER.Id })], SetupEntityAccess: [grant(MEMBER.Id)] });
    expect(accessView(ctx).hasCustomPermission('sb_perm')).toBe(true);
    expect(accessView(ctx).hasCustomPermission('Other')).toBe(false);
  });

  it('come from the members of a group assigned with no set of its own named (--assign-psg)', () => {
    const ctx = contextOf({
      PermissionSetAssignment: [assignment({ PermissionSetGroupId: GROUP.Id })],
      PermissionSetGroupComponent: [component(MEMBER.Id)],
      SetupEntityAccess: [grant(MEMBER.Id)],
    });
    expect(accessView(ctx).hasCustomPermission('Sb_Perm')).toBe(true);
  });

  it('are muted when a muting set of the group lists the permission', () => {
    const ctx = contextOf({
      PermissionSetAssignment: [assignment({ PermissionSetGroupId: GROUP.Id, PermissionSetId: GROUP_SET.Id })],
      PermissionSetGroupComponent: [component(MEMBER.Id), component(MUTING, 2)],
      SetupEntityAccess: [grant(MEMBER.Id), grant(MUTING, 'CustomPermission', 2)],
    });
    expect(accessView(ctx).hasCustomPermission('Sb_Perm')).toBe(false);
  });

  it('are held through a set the user also holds directly, whatever a group mutes', () => {
    const ctx = contextOf({
      PermissionSetAssignment: [assignment({ PermissionSetGroupId: GROUP.Id }), { Id: '0Pa2', AssigneeId: ME, PermissionSetId: MEMBER.Id }],
      PermissionSetGroupComponent: [component(MEMBER.Id), component(MUTING, 2)],
      SetupEntityAccess: [grant(MEMBER.Id), grant(MUTING, 'CustomPermission', 2)],
    });
    expect(accessView(ctx).hasCustomPermission('Sb_Perm')).toBe(true);
  });
});

describe('object permissions and record access', () => {
  const muted = () =>
    contextOf({
      PermissionSetAssignment: [assignment({ PermissionSetGroupId: GROUP.Id })],
      PermissionSetGroupComponent: [component(MEMBER.Id), component(MUTING, 2)],
      ObjectPermissions: [objectRead(MEMBER.Id, { PermissionsViewAllRecords: true, PermissionsCreate: true }), objectRead(MUTING, { PermissionsViewAllRecords: true }, 2)],
      Thing__c: [{ Id: 'a001', OwnerId: '005000000000002AAA' }],
    });

  it('a muting set takes away what it lists, and View All on the records with it', () => {
    const ctx = muted();
    const view = accessView(ctx);
    const rows = orgStore(ctx).records.rowsOf(thing);
    expect([view.canObject(thing, 'read'), view.canObject(thing, 'create')]).toEqual([false, true]);
    expect(view.records()!.may(thing, rows[0]!, 'read')).toBe(false);
  });

  it('see an assignment made mid-run in the next view', () => {
    const ctx = contextOf({ ObjectPermissions: [objectRead(MEMBER.Id, { PermissionsViewAllRecords: true })], Thing__c: [{ Id: 'a001', OwnerId: '005000000000002AAA' }], SetupEntityAccess: [grant(MEMBER.Id)] });
    const rows = () => orgStore(ctx).records.rowsOf(thing);
    const ask = () => [accessView(ctx).canObject(thing, 'read'), accessView(ctx).readable(thing, [...rows()]).length, accessView(ctx).hasCustomPermission('Sb_Perm')];
    expect(ask()).toEqual([false, 0, false]);
    const held = assignment({ PermissionSetId: MEMBER.Id });
    const id = orgStore(ctx).records.insert(ctx.sobject('PermissionSetAssignment')!, new Map(Object.entries(held).map(([k, v]) => [k.toLowerCase(), { name: k, value: value(v) }])), { id: '0Pa9' });
    expect(ask()).toEqual([true, 1, true]);
    orgStore(ctx).records.delete(id);
    expect(ask()).toEqual([false, 0, false]);
  });
});
