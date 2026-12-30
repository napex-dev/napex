// Mixed DML: setup objects and other objects do not mix in one transaction, except inside a `System.runAs` block (cases tests/Tst_RunAs).

import type { RowError } from '../order-of-execution/types.ts';
import { findField, getField, isCustomMetadata, isPlatformEvent, sobjectOf, type ApexObject } from '@napex/apex-model';

const SETUP_NAMES = new Set([
  'UserRole',
  'GroupMember',
  'PermissionSet',
  'ObjectPermissions',
  'FieldPermissions',
  'PermissionSetAssignment',
  'SetupEntityAccess',
]);

const SEEN_BY_EVERY_TEST = new Set([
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
  'CustomNotificationType',
]);

export function isSetupObject(name: string): boolean {
  return SETUP_NAMES.has(name) || SEEN_BY_EVERY_TEST.has(name);
}

function isSetup(row: ApexObject): boolean | null {
  const s = sobjectOf(row)!;
  const name = s.describe.name;
  if (SETUP_NAMES.has(name) || isCustomMetadata(s.describe)) return true;
  if (name === 'Group') return null;
  if (name === 'User') {
    const role = findField(s.describe, 'UserRoleId');
    return role && getField(s, role) !== null ? true : null;
  }
  return false;
}

export interface Transaction {
  runAs: readonly unknown[];
  job: object | null;
  firstDml: Map<object | null, { setup: boolean; object: string }>;
}

export function mixedDmlError({ runAs, job, firstDml }: Transaction, rows: ApexObject[]): RowError | null {
  if (!rows.length || runAs.length) return null;
  const kind = isSetup(rows[0]!);
  if (kind === null || isPlatformEvent(sobjectOf(rows[0]!)!.describe)) return null;
  const object = sobjectOf(rows[0]!)!.describe.name;
  const first = firstDml.get(job);
  if (!first) {
    firstDml.set(job, { setup: kind, object });
    return null;
  }
  if (first.setup === kind) return null;
  return {
    code: 'MIXED_DML_OPERATION',
    message: `DML operation on setup object is not permitted after you have updated a non-setup object (or vice versa): ${object}, original object: ${first.object}`,
    fields: [],
  };
}
