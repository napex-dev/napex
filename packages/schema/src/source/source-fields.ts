// The fields the platform gives every object of a kind (custom object, custom setting, platform event, custom metadata type), which source never states.

import { compact, type FieldSchema } from '../format.ts';

export function systemFields(name: string): FieldSchema[] {
  const audit = (n: string, label: string, type: string, referenceTo?: string): FieldSchema =>
    compact({ name: n, label, type, defaultedOnCreate: true as const, referenceTo: referenceTo ? [referenceTo] : undefined, relationshipName: referenceTo ? n.slice(0, -2) : undefined });
  const createdBy = [audit('CreatedById', 'Created By ID', 'reference', 'User'), audit('CreatedDate', 'Created Date', 'datetime')];
  if (/__e$/i.test(name)) return [...createdBy, { name: 'ReplayId', label: 'Replay ID', type: 'string', length: 1000, nillable: true }, { name: 'EventUuid', label: 'Event UUID', type: 'string', length: 36, nillable: true }];
  const id: FieldSchema = { name: 'Id', label: 'Record ID', type: 'id', defaultedOnCreate: true, idLookup: true };
  if (/__mdt$/i.test(name)) {
    const text = (n: string, label: string, length: number, nillable?: true): FieldSchema => compact({ name: n, label, type: 'string', length, nillable });
    return [
      { ...id, label: 'Custom Metadata Record ID' },
      { ...text('DeveloperName', 'Custom Metadata Record Name', 40), defaultedOnCreate: true, nameField: true },
      text('MasterLabel', 'Label', 40),
      { name: 'Language', label: 'Master Language', type: 'picklist', length: 40, restrictedPicklist: true },
      text('NamespacePrefix', 'Namespace Prefix', 15, true),
      text('Label', 'Label', 40, true),
      text('QualifiedApiName', 'Qualified API Name', 70, true),
      audit('SystemModstamp', 'System Modstamp', 'datetime'),
      { name: 'ManageableState', label: 'Manageable State', type: 'picklist', length: 40, nillable: true, hidden: true },
      { name: 'MasterLabelNorm', label: 'Master Label Normalized', type: 'string', length: 80, hidden: true },
    ];
  }
  return [
    id,
    { name: 'Name', label: 'Name', type: 'string', length: 80, nillable: true, createable: true, updateable: true, defaultedOnCreate: true, nameField: true, idLookup: true },
    { name: 'OwnerId', label: 'Owner ID', type: 'reference', referenceTo: ['Group', 'User'], relationshipName: 'Owner', namePointing: true, createable: true, updateable: true, defaultedOnCreate: true },
    { name: 'IsDeleted', label: 'Deleted', type: 'boolean', defaultedOnCreate: true },
    ...createdBy,
    audit('LastModifiedById', 'Last Modified By ID', 'reference', 'User'),
    audit('LastModifiedDate', 'Last Modified Date', 'datetime'),
    audit('SystemModstamp', 'System Modstamp', 'datetime'),
  ];
}

export const RECORD_TYPE_ID: FieldSchema = {
  name: 'RecordTypeId', label: 'Record Type ID', type: 'reference', nillable: true, createable: true, updateable: true, referenceTo: ['RecordType'], relationshipName: 'RecordType',
};

export function locationParts(field: FieldSchema): FieldSchema[] {
  if (field.type !== 'location' || !field.name.endsWith('__c')) return [];
  const base = field.name.slice(0, -3);
  const scale = field.scale ?? 0;
  const part = (axis: string): FieldSchema => compact({ name: `${base}__${axis}__s`, label: `${field.label} (${axis})`, type: 'double', precision: scale + 3, scale, nillable: true, createable: true, updateable: true, custom: true, fromSource: true, compoundFieldName: field.name, displayLocationInDecimal: field.displayLocationInDecimal });
  return [part('Latitude'), part('Longitude')];
}

export const SETUP_OWNER_ID: FieldSchema = {
  name: 'SetupOwnerId', label: 'Location', type: 'reference', nillable: true, createable: true, updateable: true, referenceTo: ['Organization', 'Profile', 'User'], relationshipName: 'SetupOwner', namePointing: true, describeFlags: 'fsgap',
};

export const VIEWED_DATES: readonly FieldSchema[] = [
  { name: 'LastViewedDate', label: 'Last Viewed Date', type: 'datetime', nillable: true },
  { name: 'LastReferencedDate', label: 'Last Referenced Date', type: 'datetime', nillable: true },
];

export const LAST_ACTIVITY_DATE: FieldSchema = { name: 'LastActivityDate', label: 'Last Activity Date', type: 'date', nillable: true };
