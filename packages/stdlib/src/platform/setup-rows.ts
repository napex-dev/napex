// Platform layer, family Setup rows: a role makes its Groups, a user is assigned its profile's permission set, and the setup objects fill and refuse as the org does (docs/explanation/design/saves.md).
//
// | Behaviour                                                                                 | Phase                   | Org setting | Case                       | Documentation                          |
// | ----------------------------------------------------------------------------------------- | ----------------------- | ----------- | -------------------------- | -------------------------------------- |
// | UserRole: DeveloperName from Name, OpportunityAccessForAccountOwner Edit                  | before customValidation | none        | order/007, sobjects/102    | object_reference: UserRole             |
// | UserRole: Role, RoleAndSubordinates, RoleAndSubordinatesInternal Groups, not DML          | after write             | none        | order/007, sobjects/101    | object_reference: Group                |
// | UserRole update: the Groups follow DeveloperName, keeping their Ids                       | after write             | none        | sobjects/103               | object_reference: Group                |
// | UserRole delete of a role no role reports to                                              | standard plan           | none        | sobjects/104               | (the recording shows nothing special)  |
// | UserRole delete of a role another role reports to: DELETE_FAILED naming that role         | after systemValidation  | none        | order/002                  | none                                   |
// | Group: DoesIncludeBosses true                                                             | before customValidation | none        | soql/119, sobjects/105     | object_reference: Group                |
// | Group insert or update as a role Group: INSUFFICIENT_ACCESS_ON_CROSS_REFERENCE_ENTITY     | after customValidation  | none        | sobjects/105               | object_reference: Group                |
// | Group delete of a role Group: the same, before any trigger                                | after systemValidation  | none        | sobjects/105, order/001    | object_reference: Group                |
// | GroupMember repeating a member: accepted, adds no row                                     | after write             | none        | sobjects/106               | object_reference: GroupMember          |
// | PermissionSetAssignment: the group's permission set, IsActive true                        | before write            | none        | sobjects/109               | object_reference: PermissionSetAssignment |
// | PermissionSetAssignment delete                                                            | standard plan           | none        | sobjects/109               | (the recording shows nothing special)  |
// | PermissionSetAssignment with both or neither set, or a duplicate: refused                 | after customValidation  | none        | sobjects/109               | object_reference: PermissionSetAssignment |
// | User: CommunityNickname "User" and 20 digits                                              | before customValidation | none        | order/007, tests/Tst_SetupUsers | object_reference: User            |
// | User: an assignment of its profile's permission set, not DML                              | after write             | none        | order/007, sobjects/109    | object_reference: PermissionSetAssignment |
// | User: IsActive true when not given; UserType from its profile, on insert | before customValidation | none       | tests/Tst_UserDefaults, tests/Tst_UserTypes | object_reference: User            |
// | User update: a changed profile replaces the profile's assignment with a new row           | after write             | none        | tests/Tst_ProfileAssignment, order/052 | object_reference: PermissionSetAssignment |
// | UserRole update, Group insert, update and delete, GroupMember insert, PermissionSetAssignment insert: no trigger, one DML statement, audit fields | standard plan | none | order/011 | (the recording shows nothing special) |
// | A Group inserted without an owner is owned by the organization                            | before customValidation | none        | order/011                  | object_reference: Group                |
// | A deleted Group takes its memberships with it                                             | write                   | none        | order/011                  | object_reference: GroupMember          |
//
// Not recorded, so a Gap: every verb not listed (a Group undelete, a GroupMember update or delete, a PermissionSetAssignment update,a UserRole undelete).

import { NotImplementedError, boolean, sobjectOf, string, type SObjectDescribe, type Value } from '@napex/plugin-api';
import { putField, stringField as text } from '../order-of-execution/stored-row.ts';
import type { CreatedFields } from '../order-of-execution/created.ts';
import { failRow, refuseOnError } from '../order-of-execution/custom-validation.ts';
import { ownFields } from '../order-of-execution/rows.ts';
import { STANDARD, type PlatformFamily } from '../order-of-execution/save-plan.ts';
import { createdDescribe, liveRows, type Attempt, type Phase, type RowError } from '../order-of-execution/types.ts';
import { rowsNamed, type StoredRecord } from '../org-store.ts';
import { ORGANIZATION_ID } from '../userinfo.ts';

/** The plan probe that pinned the records a role and a user create. */
const PROBE = 'order/007-plan-probe-setup-rows.apex';

/** The plan probe that pinned the setup rows saved directly. */
const DIRECT_PROBE = 'order/011-plan-probe-setup-rows-direct.apex';

/** The Group Types the org makes for a role. A direct DML on a group of one of them is refused. */
const ROLE_GROUP_TYPES = ['Role', 'RoleAndSubordinates', 'RoleAndSubordinatesInternal'];

/** The refusal of DML on a role's group (case sobjects/105). */
const ROLE_GROUP_LOCKED: RowError = { code: 'INSUFFICIENT_ACCESS_ON_CROSS_REFERENCE_ENTITY', message: 'insufficient access rights on cross-reference id', fields: [] };

/** The fields of a record a created save carries, from name and value pairs. */
function createdOf(d: SObjectDescribe, values: Record<string, Value>): CreatedFields {
  const fields: CreatedFields = new Map();
  for (const [name, value] of Object.entries(values)) putField(fields, d, name, value);
  return fields;
}

/** A DeveloperName from a Name: runs of characters that are no letter or digit become one underscore (case sobjects/102). */
function developerNameOf(name: string): string {
  return name.replace(/[^A-Za-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
}

/** The access to opportunities of the account owner a new UserRole has, with defaults or saved (cases order/007, sobjects/114). */
const ROLE_ACCESS = string('Edit');

/** A role without a DeveloperName gets one from its Name, and one without OpportunityAccessForAccountOwner gets Edit (cases order/007, sobjects/102). */
const fillRole: Phase = (at) => {
  for (const row of liveRows(at)) {
    const { fields } = sobjectOf(row.incoming!)!;
    const name = text(fields, 'Name');
    if (!text(fields, 'DeveloperName') && name) putField(fields, at.describe, 'DeveloperName', string(developerNameOf(name)));
    if (!text(fields, 'OpportunityAccessForAccountOwner')) putField(fields, at.describe, 'OpportunityAccessForAccountOwner', ROLE_ACCESS);
  }
};

/**
 * The groups of a saved role: Role, RoleAndSubordinates and RoleAndSubordinatesInternal, carrying the role's DeveloperName and no Name
 * (cases sobjects/101, 102). They are saved with a plan of their own, in one list per role, as the org does (case order/007).
 */
const makeRoleGroups: Phase = (at) => {
  const group = createdDescribe(at, 'Group', 'UserRole');
  for (const row of liveRows(at)) {
    if (!row.savedAs) continue;
    const developerName = text(at.store.records.get(row.savedAs)!.fields, 'DeveloperName')!;
    const groups = ROLE_GROUP_TYPES.map((type) =>
      createdOf(group, {
        DeveloperName: string(developerName),
        RelatedId: string(row.savedAs!),
        Type: string(type),
        DoesIncludeBosses: boolean(true),
        DoesSendEmailToMembers: boolean(false),
        OwnerId: string(ORGANIZATION_ID),
      }),
    );
    refuseOnError(at, row, at.saveCreated('UserRole', 'Group', 'insert', groups));
  }
};

/** A saved role is renamed: its groups follow (case sobjects/103). The groups keep their Ids. */
const followRoleGroups: Phase = (at) => {
  for (const row of liveRows(at)) {
    if (!row.savedAs) continue;
    const developerName = text(at.store.records.get(row.savedAs)!.fields, 'DeveloperName');
    if (!developerName) continue;
    // A copy: the loop updates the rows it iterates.
    for (const g of [...rowsNamed(at.ctx, 'Group')]) {
      if (text(g.fields, 'RelatedId') !== row.savedAs) continue;
      at.store.records.update(g.id, (held) => putField(held, g.describe, 'DeveloperName', string(developerName)), { asIs: true });
    }
  }
};

/** A Group saved without DoesIncludeBosses has it true (case soql/119), and a new one is owned by the organization (case order/011). */
const fillGroup: Phase = (at) => {
  for (const row of liveRows(at)) {
    const fields = sobjectOf(row.incoming!)!.fields;
    if (!ownFields(row.record).has('doesincludebosses')) putField(fields, at.describe, 'DoesIncludeBosses', boolean(true));
    if (row.kind === 'insert' && !ownFields(row.record).has('ownerid')) putField(fields, at.describe, 'OwnerId', string(ORGANIZATION_ID));
    // A group given no Type is a public group; one given null is refused (case dml/505).
    if (row.kind === 'insert' && !text(fields, 'Type')) {
      if (ownFields(row.record).has('type')) failRow(at, row, [ROLE_GROUP_LOCKED]);
      else putField(fields, at.describe, 'Type', PUBLIC_GROUP);
    }
    const name = text(fields, 'Name');
    if (row.kind === 'insert' && !ownFields(row.record).has('developername') && name) putField(fields, at.describe, 'DeveloperName', string(developerNameOf(name)));
  }
};

const PUBLIC_GROUP = string('Regular');

/** The refusal of a save of a Group of a role's Types (case sobjects/105). */
const refuseRoleGroup: Phase = (at) => {
  for (const row of liveRows(at)) {
    if (ROLE_GROUP_TYPES.includes(text(sobjectOf(row.incoming!)!.fields, 'Type') ?? '')) failRow(at, row, [ROLE_GROUP_LOCKED]);
  }
};

/** The refusal of a delete of a role's Group: before any trigger, as a system validation (cases sobjects/105, order/001). */
const refuseRoleGroupDelete: Phase = (at) => {
  for (const row of at.rows) {
    if (at.refused.has(row.index) || !row.id) continue;
    const saved: StoredRecord | undefined = at.store.records.get(row.id);
    if (!saved || saved.deleted || !ROLE_GROUP_TYPES.includes(text(saved.fields, 'Type') ?? '')) continue;
    at.errors.set(row.index, [ROLE_GROUP_LOCKED]);
    at.refused.add(row.index);
  }
  if (at.allOrNone && at.refused.size) at.stop = true;
};

/** The refusal of a delete of a role another role reports to, naming that role (case order/002). A role with users assigned is unrecorded: a Gap. */
const refuseRoleInUse: Phase = (at) => {
  for (const row of at.rows) {
    if (at.refused.has(row.index) || !row.id) continue;
    const role = at.store.records.get(row.id);
    if (!role) continue;
    const kids = at.store.records.rowsOf(at.describe).filter((r) => text(r.fields, 'ParentRoleId') === row.id);
    const assigned = rowsNamed(at.ctx, 'User').some((u) => text(u.fields, 'UserRoleId') === row.id);
    if (assigned) throw new NotImplementedError(`a delete of the role ${text(role.fields, 'Name')}, which has users assigned`, at.ctx.loc);
    if (!kids.length) continue;
    if (kids.length > 1) throw new NotImplementedError(`a delete of the role ${text(role.fields, 'Name')}, which several roles report to`, at.ctx.loc);
    const message = `Your attempt to delete the role ${text(role.fields, 'Name')} could not be completed because users are currently assigned to that role or at least one role reports to that role.: Role: ${text(kids[0]!.fields, 'Name')}\n`;
    at.errors.set(row.index, [{ code: 'DELETE_FAILED', message, fields: [] }]);
    at.refused.add(row.index);
  }
  if (at.allOrNone && at.refused.size) at.stop = true;
};

/** A GroupMember that repeats a member of its group is accepted and adds no row (case sobjects/106): it is stored deleted. */
const settleGroupMember: Phase = (at) => {
  for (const row of liveRows(at)) {
    if (!row.savedAs) continue;
    const stored = at.store.records.get(row.savedAs);
    if (!stored) continue;
    const same = (m: StoredRecord) => text(m.fields, 'GroupId') === text(stored.fields, 'GroupId') && text(m.fields, 'UserOrGroupId') === text(stored.fields, 'UserOrGroupId');
    if (rowsNamed(at.ctx, 'GroupMember').some((m) => m.id !== row.savedAs && same(m))) at.store.records.delete(row.savedAs);
  }
};

/** The permission set of a permission set group: the one row of Type Group that names it. */
function setOfGroup(at: Attempt, groupId: string): string | null {
  return rowsNamed(at.ctx, 'PermissionSet').find((s) => text(s.fields, 'PermissionSetGroupId') === groupId)?.id ?? null;
}

/** An assignment of a group is stored against the group's own permission set, and is active (case sobjects/109). */
const fillAssignment: Phase = (at) => {
  for (const row of liveRows(at)) {
    const { fields } = sobjectOf(row.incoming!)!;
    const groupId = text(fields, 'PermissionSetGroupId');
    if (groupId && !text(fields, 'PermissionSetId')) {
      const set = setOfGroup(at, groupId);
      if (!set) throw new NotImplementedError(`an assignment of ${groupId}, a permission set group with no permission set in the setup records`, at.ctx.loc);
      putField(fields, at.describe, 'PermissionSetId', string(set));
    }
    if (!ownFields(row.record).has('isactive')) putField(fields, at.describe, 'IsActive', boolean(true));
  }
};

/** The refusal of an assignment that names no set, two, or a set the user has (case sobjects/109). */
const refuseAssignment: Phase = (at) => {
  for (const row of liveRows(at)) {
    const { fields } = sobjectOf(row.incoming!)!;
    const set = text(fields, 'PermissionSetId');
    const group = text(fields, 'PermissionSetGroupId');
    if (set && group) {
      failRow(at, row, [{ code: 'INVALID_CROSS_REFERENCE_KEY', message: "We can't save this assignment because you've specified both a permission set ID and a permission set group ID. Provide either a permission set ID or permission set group ID, but not both.", fields: [] }]);
      continue;
    }
    if (!set && !group) {
      failRow(at, row, [{ code: 'INVALID_CROSS_REFERENCE_KEY', message: "We can't save this assignment because there's no permission set ID or permission set group ID.", fields: [] }]);
      continue;
    }
    const target = set ?? setOfGroup(at, group!);
    const assignee = text(fields, 'AssigneeId');
    if (target && rowsNamed(at.ctx, 'PermissionSetAssignment').some((a) => text(a.fields, 'AssigneeId') === assignee && text(a.fields, 'PermissionSetId') === target)) {
      failRow(at, row, [{ code: 'DUPLICATE_VALUE', message: `Duplicate PermissionSetAssignment.  Assignee: ${assignee?.slice(0, 15)}; Permission Set: ${target.slice(0, 15)}`, fields: ['AssigneeId', 'PermissionSetId'] }]);
    }
  }
};

/** The 20 digits of a CommunityNickname: the org's are its own; these follow the username, so a rerun gives the same. */
function nicknameDigits(username: string): string {
  let n = 0n;
  for (const c of username) n = (n * 131n + BigInt(c.charCodeAt(0))) % 100000000000000000000n;
  return n.toString().padStart(20, '0');
}

/** The UserType of a profile: the one a user of it has (Standard, PowerPartner, CspLitePortal, Guest...), which follows the profile's licence. */
function userTypeOf(at: Attempt, profileId: string | null): string | null {
  if (!profileId) return null;
  const profile = rowsNamed(at.ctx, 'Profile').find((p) => p.id === profileId);
  return profile ? text(profile.fields, 'UserType') : null;
}

/**
 * A user saved without a CommunityNickname gets "User" and 20 digits (cases order/007, tests/Tst_SetupUsers). One saved without IsActive is
 * active, and its UserType follows its profile (cases tests/Tst_UserDefaults, Tst_UserTypes: read back; the saved record in memory stays as it was).
 */
const fillUser: Phase = (at) => {
  for (const row of liveRows(at)) {
    const { fields } = sobjectOf(row.incoming!)!;
    // The parent records live on the caller's record: the copy the triggers and the save work on carries fields only.
    const { parents } = sobjectOf(row.record)!;
    // `Profile = new Profile(Name = 'Standard User')` names the profile: the org saves the user with that profile's Id (case tests/Tst_RunAsProfileName).
    const named = parents.get('profile')?.value;
    const given = named?.t === 'Ref' ? sobjectOf(named.v) : undefined;
    if (given && !text(fields, 'ProfileId')) {
      const wanted = given.fields.get('id')?.value;
      const profileName = given.fields.get('name')?.value;
      const found = wanted?.t === 'String' ? at.store.records.get(wanted.v) : profileName?.t === 'String' ? rowsNamed(at.ctx, 'Profile').find((p) => text(p.fields, 'Name') === profileName.v) : undefined;
      if (!found) throw new NotImplementedError('a User whose Profile record is neither a saved profile nor a name the org has', at.ctx.loc);
      putField(fields, at.describe, 'ProfileId', string(found.id));
    }
    if (!text(fields, 'CommunityNickname')) putField(fields, at.describe, 'CommunityNickname', string(`User${nicknameDigits(text(fields, 'Username') ?? '')}`));
    if (!ownFields(row.record).has('isactive')) putField(fields, at.describe, 'IsActive', boolean(true));
    const type = userTypeOf(at, text(fields, 'ProfileId'));
    if (type) putField(fields, at.describe, 'UserType', string(type));
  }
};

/** A new user is assigned the permission set its profile owns (cases order/007, sobjects/109: one assignment before any is made). */
const assignProfileSet: Phase = (at) => {
  const assignment = createdDescribe(at, 'PermissionSetAssignment', 'User');
  for (const row of liveRows(at)) {
    if (!row.savedAs) continue;
    const profile = text(at.store.records.get(row.savedAs)!.fields, 'ProfileId');
    const profileSet = profile ? rowsNamed(at.ctx, 'PermissionSet').find((s) => text(s.fields, 'ProfileId') === profile) : undefined;
    if (!profileSet) continue;
    refuseOnError(at, row, at.saveCreated('User', 'PermissionSetAssignment', 'insert', [createdOf(assignment, { AssigneeId: string(row.savedAs), PermissionSetId: string(profileSet.id), IsActive: boolean(true), IsRevoked: boolean(false) })]));
  }
};

/** A user moved to another profile loses the assignment of the old profile's set and gets one of the new, a row of its own (case tests/Tst_ProfileAssignment). */
const followProfile: Phase = (at) => {
  const assignment = createdDescribe(at, 'PermissionSetAssignment', 'User');
  const profileSets = new Map(rowsNamed(at.ctx, 'PermissionSet').flatMap((s): [string, string][] => (text(s.fields, 'ProfileId') ? [[s.id, text(s.fields, 'ProfileId')!]] : [])));
  for (const row of liveRows(at)) {
    if (!row.savedAs) continue;
    const profile = text(at.store.records.get(row.savedAs)!.fields, 'ProfileId');
    const stale = rowsNamed(at.ctx, 'PermissionSetAssignment').filter((a) => {
      const owner = profileSets.get(text(a.fields, 'PermissionSetId') ?? '');
      return text(a.fields, 'AssigneeId') === row.savedAs && owner !== undefined && owner !== profile;
    });
    const next = [...profileSets].find(([, owner]) => owner === profile)?.[0];
    if (!stale.length || !next) continue;
    for (const old of stale) at.store.records.delete(old.id);
    refuseOnError(at, row, at.saveCreated('User', 'PermissionSetAssignment', 'insert', [createdOf(assignment, { AssigneeId: string(row.savedAs), PermissionSetId: string(next), IsActive: boolean(true), IsRevoked: boolean(false) })]));
  }
};

export const setupRows: PlatformFamily = {
  family: 'setup rows',
  objects: [
    {
      object: 'UserRole',
      newDefaults: { OpportunityAccessForAccountOwner: ROLE_ACCESS },
      plans: {
        insert: STANDARD.before('customValidation', fillRole, { touches: ['Name', 'DeveloperName', 'OpportunityAccessForAccountOwner'] })
          .after('write', makeRoleGroups, { touches: ['DeveloperName'] })
          .pinnedBy(PROBE),
        update: STANDARD.after('write', followRoleGroups, { touches: ['DeveloperName'] }).pinnedBy(DIRECT_PROBE),
        delete: STANDARD.after('systemValidation', refuseRoleInUse, { touches: ['Name', 'ParentRoleId'] }).pinnedBy('order/002-update-a-user-role.apex'),
      },
    },
    {
      object: 'Group',
      newDefaults: { Type: PUBLIC_GROUP },
      plans: {
        insert: STANDARD.before('customValidation', fillGroup, { touches: ['DoesIncludeBosses', 'OwnerId', 'Type', 'DeveloperName'] }).after('customValidation', refuseRoleGroup, { touches: ['Type'] }).pinnedBy(DIRECT_PROBE),
        update: STANDARD.after('customValidation', refuseRoleGroup, { touches: ['Type'] }).pinnedBy(DIRECT_PROBE),
        delete: STANDARD.after('systemValidation', refuseRoleGroupDelete, { touches: ['Type'] }).pinnedBy(DIRECT_PROBE),
      },
    },
    {
      object: 'GroupMember',
      plans: {
        insert: STANDARD.after('write', settleGroupMember, { touches: ['GroupId', 'UserOrGroupId'] }).pinnedBy(DIRECT_PROBE),
      },
    },
    {
      object: 'PermissionSetAssignment',
      plans: {
        insert: STANDARD.after('customValidation', refuseAssignment, { touches: ['PermissionSetGroupId', 'PermissionSetId', 'AssigneeId'] }).before('write', fillAssignment, { touches: ['PermissionSetGroupId', 'PermissionSetId', 'IsActive'] }).pinnedBy(DIRECT_PROBE),
        delete: { plain: 'sobjects/109' },
      },
    },
    {
      object: 'User',
      plans: {
        insert: STANDARD.before('customValidation', fillUser, { touches: ['CommunityNickname', 'Username', 'IsActive', 'ProfileId', 'UserType'] })
          .after('write', assignProfileSet, { touches: ['ProfileId'] })
          .pinnedBy(PROBE),
        update: STANDARD.after('write', followProfile, { touches: ['ProfileId'] }).pinnedBy('order/052-plan-probe-user-profile-change.apex'),
      },
    },
  ],
  created: [
    { object: 'Group', by: 'UserRole', plans: { insert: STANDARD.without(['customValidation'], { touches: [] }).pinnedBy(PROBE) } },
    { object: 'PermissionSetAssignment', by: 'User', plans: { insert: STANDARD.pinnedBy(PROBE) } },
  ],
};
