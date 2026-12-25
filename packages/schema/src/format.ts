// The schema format: an SObject's describe as the standard schema and the source and org readers give it. Schema and metadata, no record data.
import type { CustomMetadataRecord, FieldDescribe, OrgSetting, OrgSettings, PicklistValue, SObjectDescribe } from '@napex/apex-model';

export interface SchemaIndex {
  from:
    | { org: string; apiVersion: string }
    | { source: string }
    | { standard: string; apiVersion: string };
  builtAt: string;
  complete: boolean;
  objects: { name: string; keyPrefix?: string; custom?: true }[];
  customMetadata: string[];
  records?: string[];
  orgDomain?: string;
  runningUser?: string;
  settings?: Partial<Record<OrgSetting, boolean>>;
}

export interface ApexTypeNames {
  platform: Record<string, string[]>;
  classes: string[];
}

type Labelled<T extends { label?: string }> = T & Required<Pick<T, 'label'>>;

export interface SObjectSchema extends Labelled<SObjectDescribe<FieldSchema>> {
  activities?: true;
  history?: true;
  sharingReasons?: string[];
}

export interface FieldSchema extends Labelled<FieldDescribe<PicklistEntry>> {
  digits?: number;
  htmlFormatted?: true;
  restrictedDelete?: true;
  controllerName?: string;
}

export interface PicklistEntry extends PicklistValue {
  validFor?: string;
  controlledBy?: readonly string[];
}

export interface ReadSchema {
  from: SchemaIndex['from'];
  complete: boolean;
  objects: SObjectSchema[];
  customMetadata: Map<string, CustomMetadataRecord[]>;
  apexTypes?: ApexTypeNames;
  records?: Map<string, CustomMetadataRecord[]>;
  orgDomain?: string;
  runningUser?: string;
  settings?: OrgSettings;
}

export const SETUP_OBJECTS = [
  'OrgWideEmailAddress',
  'EmailTemplate',
  'Profile',
  'Organization',
  'UserRole',
  'Group',
  'PermissionSet',
  'PermissionSetGroup',
  'PermissionSetGroupComponent',
  'UserLicense',
  'User',
  'CustomPermission',
  'PermissionSetAssignment',
  'SetupEntityAccess',
  'RecordType',
  'TaskStatus',
  'OpportunityStage',
];

export const SETUP_FILTERS: Record<string, string> = {
  PermissionSetAssignment: "AssigneeId = '$USER'",
  SetupEntityAccess: "SetupEntityType = 'CustomPermission'",
};

export function compact<T extends object>(o: T): T {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(o)) {
    if (v === null || v === undefined || v === false || (Array.isArray(v) && v.length === 0)) continue;
    out[k] = v;
  }
  return out as T;
}
