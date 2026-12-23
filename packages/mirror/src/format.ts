// The schema format: the describe of an SObject as the standard schema, the source reader and the org reader (maintainer tooling) give it (docs/explanation/design/project.md). Schema only: no record data.
// Custom metadata records are metadata, so they are in.

import type { CustomMetadataRecord, FieldDescribe, PicklistValue, SObjectDescribe } from '@napex/plugin-api';
import type { OrgSetting, OrgSettings } from './settings.ts';

/** What a schema store was built from, and every SObject type it holds. */
export interface MirrorIndex {
  from:
    | { org: string; apiVersion: string }
    | { source: string }
    /** The standard schema Napex ships for an org variant (docs/explanation/design/project.md). */
    | { standard: string; apiVersion: string };
  builtAt: string;
  /**
   * True when the mirror lists every SObject type of the org, so a name not in
   * it is certainly not an SObject. A mirror built from source lists only the
   * objects in the folder, and is never complete.
   */
  complete: boolean;
  objects: { name: string; keyPrefix?: string; custom?: true }[];
  /** Custom metadata types the store holds records of. */
  customMetadata: string[];
  /** Setup objects the store holds records of (docs/explanation/design/project.md). */
  records?: string[];
  /** The org's My Domain host (`acme.my.salesforce.com`), which `Url.getOrgDomainUrl()` answers from. Built from an org only. */
  orgDomain?: string;
  /** The Id of the user the mirror was built as: the org's own rows that name that user stand for the running user. */
  runningUser?: string;
  /** The org settings that have a value (docs/explanation/design/saves.md). Missing in a mirror built before they were read; a setting not listed is unread. */
  settings?: Partial<Record<OrgSetting, boolean>>;
}

/**
 * types.json: the Apex type names an org has besides its SObjects. With a
 * complete mirror they make "Invalid type" certain (docs/explanation/design/language.md).
 */
export interface ApexTypeNames {
  /** Platform namespace → its types (`System` → `String`, `Messaging` → `SingleEmailMessage`). */
  platform: Record<string, string[]>;
  /** The org's top-level Apex classes and interfaces: `Name`, or `ns.Name` in a package namespace. */
  classes: string[];
}

/** A shape of the plugin API whose label is always there, as every stored object's and field's is. */
type Labelled<T extends { label?: string }> = T & Required<Pick<T, 'label'>>;

/** objects/<Name>.json: the describe (the plugin API's shapes, docs/explanation/design/project.md) and the facts only the project schema build reads. */
export interface SObjectSchema extends Labelled<SObjectDescribe<FieldSchema>> {
  /** Read from source: tasks and events may name a record of this object as their WhatId (enableActivities). */
  activities?: true;
  /** Read from source: the object keeps field history (enableHistory, or a field with trackHistory), so the org adds `<Name>__History`. */
  history?: true;
  /** Read from source: the Apex sharing reasons (`sharingReasons/`), by their qualified names: the RowCause values `<Name>__Share` adds to Manual. */
  sharingReasons?: string[];
}

export interface FieldSchema extends Labelled<FieldDescribe<PicklistEntry>> {
  /** An integer field's total digits, as the describe gives them. */
  digits?: number;
  htmlFormatted?: true;
  restrictedDelete?: true;
  /** The controlling field of a dependent picklist. */
  controllerName?: string;
}

export interface PicklistEntry extends PicklistValue {
  /** The describe's bitmap of controlling values this value is valid for (dependent picklists). */
  validFor?: string;
  /** Read from source (`valueSettings`): the controlling values this value is valid for. */
  controlledBy?: readonly string[];
}

/** A whole mirror in memory, as builders produce it. */
export interface Mirror {
  from: MirrorIndex['from'];
  complete: boolean;
  objects: SObjectSchema[];
  /** Custom metadata type → its records. */
  customMetadata: Map<string, CustomMetadataRecord[]>;
  /** Built from an org only. */
  apexTypes?: ApexTypeNames;
  /** Setup object → its records, as a test sees them without SeeAllData (docs/explanation/design/project.md). Built from an org only. */
  records?: Map<string, CustomMetadataRecord[]>;
  /** The org's My Domain host. Built from an org only. */
  orgDomain?: string;
  /** The Id of the user that built the mirror (see MirrorIndex.runningUser). */
  runningUser?: string;
  /** The org settings (docs/explanation/design/saves.md), each true, false or unread. */
  settings?: OrgSettings;
}

/**
 * Setup objects whose records a test sees without SeeAllData and the mirror
 * keeps from an org. Checked in the scratch org (cases/tests/Tst_SetupObjects).
 */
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

/**
 * Setup objects the mirror keeps only some rows of, as a SOQL condition. `$USER` is the building user's Id.
 * PermissionSetAssignment: the user's own; SetupEntityAccess: the custom permission grants (docs/explanation/design/project.md).
 */
export const SETUP_FILTERS: Record<string, string> = {
  PermissionSetAssignment: "AssigneeId = '$USER'",
  SetupEntityAccess: "SetupEntityType = 'CustomPermission'",
};

/** Drops null, undefined, false and empty arrays, so files list only what is set. */
export function compact<T extends object>(o: T): T {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(o)) {
    if (v === null || v === undefined || v === false || (Array.isArray(v) && v.length === 0)) continue;
    out[k] = v;
  }
  return out as T;
}
