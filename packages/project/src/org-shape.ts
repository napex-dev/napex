// What an org adds to the objects of its source that source does not say: key prefixes, the Master record type, the lookups whose targets are the org's own objects, and the History and Share objects it makes (docs/explanation/design/project.md).

import { idSuffix, type ChildRelationship, type RecordType } from '@napex/plugin-api';
import type { FieldSchema, SObjectSchema } from '@napex/mirror';

const ALPHABET = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';

/** The first characters of a key prefix by kind of object, as an org assigns them: events `e0x`, custom metadata `m0x`, big objects `k0x`, anything else `a0x`...`azz`. */
function prefixStart(name: string): { lead: string; free: number } {
  if (/__e$/i.test(name)) return { lead: 'e0', free: 1 };
  if (/__mdt$/i.test(name)) return { lead: 'm', free: 2 };
  if (/__b$/i.test(name)) return { lead: 'k', free: 2 };
  return { lead: 'a', free: 2 };
}

const hash = (text: string): number => {
  let h = 2166136261;
  for (const c of text.toLowerCase()) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  return h;
};

/**
 * A key prefix for every object that has none: an org assigns one at creation, which source cannot say, so each gets a stable one from its name.
 * It never repeats one in `taken` (the standard schema's) nor another object's; a collision moves to the next free prefix, objects taken in name order.
 */
export function keyPrefixes(objects: SObjectSchema[], taken: Iterable<string>): Map<string, string> {
  const used = new Set([...taken, ...objects.flatMap((o) => (o.keyPrefix ? [o.keyPrefix] : []))].map((p) => p.toLowerCase()));
  const out = new Map<string, string>();
  for (const o of objects.filter((x) => !x.keyPrefix).sort((a, b) => a.name.toLowerCase().localeCompare(b.name.toLowerCase()))) {
    const { lead, free } = prefixStart(o.name);
    const space = ALPHABET.length ** free;
    // An org gives custom metadata types `m00`, `m01`... in the order they were made (sobjects/130), and a test may spell `m00`: the first free one.
    const start = lead === 'm' ? 0 : hash(o.name) % space;
    for (let i = 0; i < space; i++) {
      const n = (start + i) % space;
      const tail = free === 1 ? ALPHABET[n]! : `${ALPHABET[Math.floor(n / ALPHABET.length)]}${ALPHABET[n % ALPHABET.length]}`;
      const prefix = `${lead}${tail}`;
      if (used.has(prefix.toLowerCase())) continue;
      used.add(prefix.toLowerCase());
      out.set(o.name.toLowerCase(), prefix);
      break;
    }
  }
  return out;
}

const MASTER: RecordType = { developerName: 'Master', name: 'Master', id: '012000000000000AAA', active: true, master: true };

/**
 * `recordTypes` with the Master record type, where the object has record types: it is the default when it is the only one.
 * A standard object has them when the standard schema carries its Master record type (the objects an org lets record types on) or the source gives it one, a custom object always (`__c`, custom settings too).
 */
export function withMaster(name: string, recordTypes: readonly RecordType[] | undefined): readonly RecordType[] | undefined {
  if (!recordTypes?.length && !/__c$/i.test(name)) return recordTypes;
  const own = (recordTypes ?? []).filter((r) => !r.master);
  return [...own, own.length ? MASTER : { ...MASTER, default: true }];
}

const MIDDLE_NAME_OBJECTS = ['contact', 'lead', 'user'];

/** `o` with MiddleName, the field an org that turns middle names on gives Contact, Lead and User. */
export function withMiddleName(o: SObjectSchema): SObjectSchema {
  if (!MIDDLE_NAME_OBJECTS.includes(o.name.toLowerCase()) || o.fields.some((f) => f.name === 'MiddleName')) return o;
  const at = o.fields.findIndex((f) => f.name === 'FirstName');
  const field: FieldSchema = { name: 'MiddleName', label: 'Middle Name', type: 'string', length: 40, nillable: true, createable: true, updateable: true };
  return { ...o, fields: at < 0 ? [...o.fields, field] : [...o.fields.slice(0, at + 1), field, ...o.fields.slice(at + 1)] };
}

/** An Id for a record type of source, which cannot say it: of the record type kind (`012`), stable from the object and developer name, and different in every org like a real one. */
function recordTypeId(object: string, developerName: string): string {
  const n = hash(`${object}.${developerName}`);
  const id15 = `012${ALPHABET[(n >>> 25) % 36]}${String(n % 10 ** 8).padStart(8, '0')}${ALPHABET[(n >>> 20) % 36]}${ALPHABET[(n >>> 15) % 36]}${ALPHABET[(n >>> 10) % 36]}`;
  return id15 + idSuffix(id15);
}

/** `records` of a custom metadata type with an Id on each that has none: the type's key prefix, then a part stable from the type and the record's developer name, so the Id is the same on every run and changes with neither a new record nor a file moved. */
export function withCustomMetadataIds<R extends Record<string, string | number | boolean | null>>(type: string, keyPrefix: string, records: R[]): R[] {
  return records.map((r) => {
    if (r.Id) return r;
    const id15 = `${keyPrefix}SB2${String(hash(`${type}.${r.NamespacePrefix ? `${r.NamespacePrefix}__` : ''}${String(r.DeveloperName)}`) % 10 ** 9).padStart(9, '0')}`;
    return { ...r, Id: id15 + idSuffix(id15) };
  });
}

/** `recordTypes` with an Id on each that has none. */
export function withRecordTypeIds(object: string, recordTypes: readonly RecordType[] | undefined): readonly RecordType[] | undefined {
  return recordTypes?.map((r) => (r.id || r.master ? r : { ...r, id: recordTypeId(object, r.developerName) }));
}

/** The RecordType rows of an object's record types, the Master record type left out: it has no row. */
export function recordTypeRows(o: SObjectSchema): Record<string, string | boolean | null>[] {
  return (o.recordTypes ?? []).filter((r) => !r.master && r.id).map((r) => ({ Id: r.id!, DeveloperName: r.developerName, Name: r.name, SobjectType: o.name, IsActive: !!r.active, NamespacePrefix: null, Description: null }));
}

/** Whether the org keeps a `__Share` table for the object: its default access is Private or Read for internal users, or for external users. */
function hasShare(o: SObjectSchema): boolean {
  return [o.sharingModel, o.externalSharingModel].some((model) => model === 'Private' || model === 'Read');
}

/** Child relationships every custom object has in an org, whatever its source says: files, notes, attachments and approvals (read from a describe of a custom object). */
type PlatformChild = [child: string, field: string, relationship: string | undefined, cascade: boolean];

/**
 * Child relationships every custom object has in an org (case describe/103, describe/015): files, notes, approvals, feeds, topics and the change events.
 * The list is what the recording's org gives, Finance objects included.
 */
const CUSTOM_CHILDREN: PlatformChild[] = [
  ['AIInsightValue', 'SobjectLookupValueId', undefined, true],
  ['AIRecordInsight', 'TargetId', undefined, false],
  ['ActivityRecurrence2', 'WhatId', undefined, false],
  ['ActivityRecurrence2Exception', 'WhatId', undefined, false],
  ['ApprovalSubmission', 'RelatedRecordId', 'ApprovalSubmissions', false],
  ['ApprovalWorkItem', 'RelatedRecordId', 'ApprovalWorkItems', false],
  ['AttachedContentDocument', 'LinkedEntityId', 'AttachedContentDocuments', true],
  ['Attachment', 'ParentId', 'Attachments', true],
  ['CollaborationGroupRecord', 'RecordId', 'RecordAssociatedGroups', true],
  ['CollaborationGroupRecordChangeEvent', 'RecordId', undefined, false],
  ['CombinedAttachment', 'ParentId', 'CombinedAttachments', true],
  ['ContactRequest', 'WhatId', 'ContactRequests', false],
  ['ContentDistribution', 'RelatedRecordId', undefined, true],
  ['ContentDocumentLink', 'LinkedEntityId', 'ContentDocumentLinks', true],
  ['ContentDocumentLinkChangeEvent', 'LinkedEntityId', undefined, false],
  ['ContentVersion', 'FirstPublishLocationId', undefined, false],
  ['ContentVersionChangeEvent', 'FirstPublishLocationId', undefined, false],
  ['DuplicateRecordItem', 'RecordId', 'DuplicateRecordItems', true],
  ['EmailMessageChangeEvent', 'RelatedToId', undefined, false],
  ['EntitySubscription', 'ParentId', 'FeedSubscriptionsForEntity', true],
  ['EventChangeEvent', 'WhatId', undefined, false],
  ['EventRelationChangeEvent', 'RelationId', undefined, false],
  ['FeedComment', 'ParentId', undefined, false],
  ['FeedItem', 'ParentId', undefined, true],
  ['FinanceBalanceSnapshot', 'LegalEntityId', 'FinanceBalanceSnapshots', false],
  ['FinanceBalanceSnapshot', 'ReferenceEntityId', 'FinanceBalanceSnapshots', false],
  ['FinanceBalanceSnapshotChangeEvent', 'LegalEntityId', undefined, false],
  ['FinanceBalanceSnapshotChangeEvent', 'ReferenceEntityId', undefined, false],
  ['FinanceTransaction', 'DestinationEntityId', 'DestinationFinanceTransactions', false],
  ['FinanceTransaction', 'LegalEntityId', 'FinanceTransactions', false],
  ['FinanceTransaction', 'ParentReferenceEntityId', 'ParentFinanceTransactions', false],
  ['FinanceTransaction', 'ReferenceEntityId', 'FinanceTransactions', false],
  ['FinanceTransaction', 'SourceEntityId', 'SourceFinanceTransactions', false],
  ['FinanceTransactionChangeEvent', 'DestinationEntityId', undefined, false],
  ['FinanceTransactionChangeEvent', 'LegalEntityId', undefined, false],
  ['FinanceTransactionChangeEvent', 'ParentReferenceEntityId', undefined, false],
  ['FinanceTransactionChangeEvent', 'ReferenceEntityId', undefined, false],
  ['FinanceTransactionChangeEvent', 'SourceEntityId', undefined, false],
  ['FlowExecutionErrorEvent', 'ContextRecordId', undefined, false],
  ['FlowOrchestrationWorkItem', 'RelatedRecordId', 'FlowOrchestrationWorkItems', false],
  ['FlowRecordRelation', 'RelatedRecordId', undefined, false],
  ['Note', 'ParentId', 'Notes', true],
  ['NoteAndAttachment', 'ParentId', 'NotesAndAttachments', true],
  ['ProcessException', 'AttachedToId', 'ProcessExceptions', true],
  ['ProcessExceptionChangeEvent', 'AttachedToId', undefined, false],
  ['ProcessExceptionEvent', 'AttachedToId', undefined, false],
  ['ProcessInstance', 'TargetObjectId', 'ProcessInstances', true],
  ['ProcessInstanceChangeEvent', 'TargetObjectId', undefined, false],
  ['ProcessInstanceHistory', 'TargetObjectId', 'ProcessSteps', false],
  ['RecordAction', 'RecordId', 'RecordActions', true],
  ['RecordActionHistory', 'ParentRecordId', 'RecordActionHistories', false],
  ['TaskChangeEvent', 'WhatId', undefined, false],
  ['TopicAssignment', 'EntityId', 'TopicAssignments', true],
  ['UserDefinedLabelAssignment', 'ItemId', 'UserDefinedLabelAssignments', true],
];

/** What activities enabled adds: the tasks and events that name the record, and the views of them. */
const ACTIVITY_CHILDREN: PlatformChild[] = [
  ['Task', 'WhatId', 'Tasks', true],
  ['Event', 'WhatId', 'Events', true],
  ['ActivityHistory', 'WhatId', 'ActivityHistories', true],
  ['OpenActivity', 'WhatId', 'OpenActivities', true],
  ['EmailMessage', 'RelatedToId', 'Emails', false],
  ['OutgoingEmail', 'RelatedToId', undefined, false],
];

/** `children` of a custom object of source with the relationships the org adds: files and notes, activities when enabled, and its History and Share objects. */
export function withPlatformChildren(o: SObjectSchema, children: readonly ChildRelationship[] | undefined): readonly ChildRelationship[] | undefined {
  if (!/__c$/i.test(o.name) || o.customSetting) return children;
  const stem = o.name.slice(0, -'__c'.length);
  const added: PlatformChild[] = [
    ...CUSTOM_CHILDREN,
    ...(o.activities ? ACTIVITY_CHILDREN : []),
    ...(o.history ? [[`${stem}__History`, 'ParentId', 'Histories', true] as PlatformChild] : []),
    ...(hasShare(o) ? [[`${stem}__Share`, 'ParentId', 'Shares', true] as PlatformChild] : []),
  ];
  const have = new Set((children ?? []).filter((r) => r.relationshipName).map((r) => r.relationshipName!.toLowerCase()));
  return [
    ...(children ?? []),
    ...added
      .filter(([, , name]) => !name || !have.has(name.toLowerCase()))
      .map(([childSObject, field, relationshipName, cascade]) => ({ childSObject, field, ...(relationshipName && { relationshipName }), ...(cascade && { cascadeDelete: true as const }) })),
  ];
}

/** The lookups whose targets are the org's own objects: field → the custom objects it may point to besides the standard targets. */
export interface OrgTargets {
  /** Custom objects with activities enabled: what a task's or event's WhatId may name. */
  activities: string[];
  /** Every custom object (`__c`): what files, notes and attachments may be put on. */
  attachable: string[];
}

export function orgTargets(source: SObjectSchema[]): OrgTargets {
  const custom = source.filter((o) => /__c$/i.test(o.name));
  return { activities: custom.filter((o) => o.activities).map((o) => o.name), attachable: custom.map((o) => o.name) };
}

/** Where the org's own objects are targets of a standard object's lookup: `<object>.<field>` in lower case. */
const ATTACHABLE_LOOKUPS = ['contentdocumentlink.linkedentityid', 'contentversion.firstpublishlocationid', 'note.parentid', 'attachment.parentid'];
const ACTIVITY_LOOKUPS = ['task.whatid', 'event.whatid', 'emailmessage.relatedtoid'];

/** `fields` of the standard object `name` with the org's own objects added to the targets of the lookups that take them. */
export function withOrgTargets(name: string, fields: readonly FieldSchema[], targets: OrgTargets): readonly FieldSchema[] {
  return fields.map((f) => {
    const key = `${name}.${f.name}`.toLowerCase();
    const extra = ATTACHABLE_LOOKUPS.includes(key) ? targets.attachable : ACTIVITY_LOOKUPS.includes(key) ? targets.activities : [];
    return extra.length && f.referenceTo ? { ...f, referenceTo: [...f.referenceTo, ...extra.filter((t) => !f.referenceTo!.includes(t))] } : f;
  });
}

/** Fields the platform makes writable once the org's feature is on, which a new org's describe lists read-only: a project that writes one has the feature. */
const FEATURE_WRITABLE = ['emailmessage.isexternallyvisible'];

/** The standard share tables whose rows go with their record: deleting the record deletes them, undeleting brings them back (case tests/Tst_StdShareRows). Their parent column is `<Object>Id`. */
const STANDARD_SHARES = new Set(['AccountShare', 'OpportunityShare', 'CaseShare', 'LeadShare', 'ContactShare']);

/** `fields` of a standard share table with its parent column cascading, as a master-detail field does. */
export function withShareCascade(name: string, fields: readonly FieldSchema[]): readonly FieldSchema[] {
  if (!STANDARD_SHARES.has(name)) return fields;
  const parent = `${name.slice(0, -'Share'.length)}Id`;
  return fields.map((f) => (f.name === parent ? { ...f, cascadeDelete: true } : f));
}

export function withFeatureWritable(name: string, fields: readonly FieldSchema[]): readonly FieldSchema[] {
  return fields.map((f) => (FEATURE_WRITABLE.includes(`${name}.${f.name}`.toLowerCase()) ? { ...f, createable: true, updateable: true } : f));
}

const audit = (n: string, label: string, type: string, referenceTo?: string): FieldSchema => ({ name: n, label, type, defaultedOnCreate: true, ...(referenceTo && { referenceTo: [referenceTo], relationshipName: n.slice(0, -2) }) });

/** The `__History` object of an object that tracks field history, as the org makes it. */
function historyOf(parent: SObjectSchema, name: string): SObjectSchema {
  return {
    name,
    label: `${parent.label} History`,
    custom: true,
    queryable: true,
    fields: [
      { name: 'Id', label: 'History ID', type: 'id', defaultedOnCreate: true, idLookup: true },
      audit('IsDeleted', 'Deleted', 'boolean'),
      { name: 'ParentId', label: `${parent.label} ID`, type: 'reference', referenceTo: [parent.name], relationshipName: 'Parent' },
      audit('CreatedById', 'Created By ID', 'reference', 'User'),
      audit('CreatedDate', 'Created Date', 'datetime'),
      { name: 'Field', label: 'Field', type: 'picklist', length: 255, restrictedPicklist: true },
      { name: 'DataType', label: 'Data Type', type: 'string', length: 255, nillable: true },
      { name: 'OldValue', label: 'Old Value', type: 'anyType', nillable: true },
      { name: 'NewValue', label: 'New Value', type: 'anyType', nillable: true },
    ],
  };
}

/** The `__Share` object of an object whose default access is private or read only, as the org makes it. */
function shareOf(parent: SObjectSchema, name: string): SObjectSchema {
  return {
    name,
    label: `${parent.label} Share`,
    custom: true,
    queryable: true,
    createable: true,
    updateable: true,
    deletable: true,
    fields: [
      { name: 'Id', label: 'Share ID', type: 'id', defaultedOnCreate: true, idLookup: true },
      { name: 'ParentId', label: 'Parent ID', type: 'reference', createable: true, cascadeDelete: true, referenceTo: [parent.name], relationshipName: 'Parent' },
      { name: 'UserOrGroupId', label: 'User/Group ID', type: 'reference', createable: true, referenceTo: ['Group', 'User'], relationshipName: 'UserOrGroup' },
      { name: 'AccessLevel', label: 'Access Level', type: 'picklist', length: 40, createable: true, updateable: true, restrictedPicklist: true, picklist: ['Read', 'Edit', 'All'].map((value) => ({ value, label: value, active: true })) },
      { name: 'RowCause', label: 'Row Cause', type: 'picklist', length: 40, nillable: true, createable: true, defaultedOnCreate: true, picklist: [...(parent.sharingReasons ?? []), 'Manual'].map((value) => ({ value, label: value, active: true as const })) },
      audit('LastModifiedDate', 'Last Modified Date', 'datetime'),
      audit('LastModifiedById', 'Last Modified By ID', 'reference', 'User'),
      audit('IsDeleted', 'Deleted', 'boolean'),
    ],
  };
}

/** The History and Share objects the org makes for the custom objects of source, unless source has an object of that name. */
export function implicitObjects(source: SObjectSchema[]): SObjectSchema[] {
  const names = new Set(source.map((o) => o.name.toLowerCase()));
  const out: SObjectSchema[] = [];
  for (const o of source.filter((x) => /__c$/i.test(x.name) && !x.customSetting)) {
    const stem = o.name.slice(0, -'__c'.length);
    if (o.history && !names.has(`${stem}__history`.toLowerCase())) out.push(historyOf(o, `${stem}__History`));
    if (hasShare(o) && !names.has(`${stem}__share`.toLowerCase())) out.push(shareOf(o, `${stem}__Share`));
  }
  return out;
}
