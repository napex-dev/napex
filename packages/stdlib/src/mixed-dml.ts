// Mixed DML: setup objects and other objects do not mix in one transaction, except inside a `System.runAs` block (cases tests/Tst_RunAs).

import { runningJob } from './limits.ts';
import { RUN_AS_STATE, findField, getField, sobjectOf, type ApexObject, type NativeContext, type RunAsState } from '@napex/plugin-api';

/** The transaction's first DML to a setup object or to a data object, outside any runAs block. */
interface MixedState {
  setup: boolean;
  object: string;
}

const STATE = { name: 'MixedDml' };

/** The setup objects the org does not let DML mix with data objects (cases sobjects/101-109). One per line. */
const SETUP_NAMES = new Set([
  'UserRole',
  'GroupMember',
  'PermissionSet',
  'ObjectPermissions',
  'FieldPermissions',
  'PermissionSetAssignment',
  'SetupEntityAccess',
]);

/** The objects besides mixed DML's that a test without SeeAllData sees the org's rows of: the users and profiles they point at, and what no source holds, the org-wide addresses and email templates (docs/explanation/design/project.md). */
const SEEN_BY_EVERY_TEST = new Set([
  // A Group mixes with data objects, though its members do not (case tests/Tst_MixedDmlCustomSetting); the groups of the org's roles are seen by every test.
  'Group',
  'User',
  'Profile',
  'PermissionSetGroup',
  'PermissionSetGroupComponent',
  'CustomPermission',
  'Site',
  'Domain',
  'DomainSite',
  'UserLicense',
  'OpportunityStage',
  'OrgWideEmailAddress',
  'EmailTemplate',
]);

/** Whether an object is one whose seeded records every test sees, not only SeeAllData tests (docs/explanation/design/project.md): the setup objects of mixed DML, and the others a test sees in an org. */
export function isSetupObject(name: string): boolean {
  return SETUP_NAMES.has(name) || SEEN_BY_EVERY_TEST.has(name);
}

/**
 * Whether the rows are of a setup object (true), a data object (false), or of an object the org lets mix with either
 * (null: a User without a role).
 */
function isSetup(row: ApexObject): boolean | null {
  const s = sobjectOf(row)!;
  const name = s.describe.name;
  if (SETUP_NAMES.has(name)) return true;
  // A Group mixes with anything, as a user without a role does (case tests/Tst_MixedDmlCustomSetting; the members of a group do not).
  if (name === 'Group') return null;
  if (name === 'User') {
    const role = findField(s.describe, 'UserRoleId');
    return role && getField(s, role) !== null ? true : null;
  }
  return false;
}

/** The error the org gives for DML that mixes setup and data objects, or null; the DML counts toward the transaction otherwise. */
export function mixedDmlError(ctx: NativeContext, rows: ApexObject[]): { code: string; message: string; fields: string[] } | null {
  if (!rows.length || ctx.runState(RUN_AS_STATE, (): RunAsState => ({ users: [] })).users.length) return null;
  const kind = isSetup(rows[0]!);
  if (kind === null) return null;
  const object = sobjectOf(rows[0]!)!.describe.name;
  // An async job is a transaction of its own: its DML does not mix with what the test did before it ran.
  const firsts = ctx.runState(STATE, () => new Map<object | null, MixedState>());
  const job = runningJob(ctx);
  const first = firsts.get(job);
  if (!first) {
    firsts.set(job, { setup: kind, object });
    return null;
  }
  const state = { first };
  if (state.first.setup === kind) return null;
  return {
    code: 'MIXED_DML_OPERATION',
    message: `DML operation on setup object is not permitted after you have updated a non-setup object (or vice versa): ${object}, original object: ${state.first.object}`,
    fields: [],
  };
}
