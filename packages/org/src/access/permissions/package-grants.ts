// What installing a package for all users grants each profile on the package's fields (docs/explanation/design/access.md).

import type { FieldDescribe, SObjectDescribe } from '@napex/apex-model';
import { customFieldTakesPermissions } from './permissionable-fields.ts';

export interface FieldGrant {
  SobjectType: string;
  Field: string;
  PermissionsRead: boolean;
  PermissionsEdit: boolean;
}

const GRANTED_LICENSES = new Set([
  'Analytics Cloud Integration User',
  'Company Communities',
  'CPQ Integration User',
  'Force.com - App Subscription',
  'Identity',
  'Partner App Subscription',
  'Salesforce',
  'Salesforce Integration',
  'Salesforce Platform',
  'XOrg Proxy User',
]);

export const takesPackageGrants = (license: string | undefined): boolean => license === undefined || GRANTED_LICENSES.has(license);

export interface ObjectGrant {
  profile: string;
  SobjectType: string;
  PermissionsRead: boolean;
  PermissionsCreate: boolean;
  PermissionsEdit: boolean;
  PermissionsDelete: boolean;
  PermissionsViewAllRecords: boolean;
  PermissionsModifyAllRecords: boolean;
}

const OBJECT_GRANTS = [
  { profile: 'System Administrator', PermissionsRead: true, PermissionsCreate: true, PermissionsEdit: true, PermissionsDelete: true, PermissionsViewAllRecords: true, PermissionsModifyAllRecords: true },
  { profile: 'Analytics Cloud Integration User', PermissionsRead: true, PermissionsCreate: false, PermissionsEdit: false, PermissionsDelete: false, PermissionsViewAllRecords: true, PermissionsModifyAllRecords: false },
];

export function packageObjectGrants(object: SObjectDescribe): ObjectGrant[] {
  if (object.customSetting || !/__c$/i.test(object.name)) return [];
  return OBJECT_GRANTS.map((grant) => ({ ...grant, SobjectType: object.name }));
}

export function packageFieldGrants(object: SObjectDescribe, fields: readonly FieldDescribe[]): FieldGrant[] {
  if (object.customSetting || /__(?!c$)[a-z]+$/i.test(object.name)) return [];
  return fields
    .filter((f) => /__c$/i.test(f.name) && !f.autoNumber && customFieldTakesPermissions(f))
    .map((f) => ({ SobjectType: object.name, Field: `${object.name}.${f.name}`, PermissionsRead: true, PermissionsEdit: !f.calculated }));
}

export const isPackageField = (field: string): boolean => /\.[a-z][a-z0-9]*__\w+__c$/i.test(field);
