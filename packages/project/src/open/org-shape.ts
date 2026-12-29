// What an org adds to the objects of its source that source does not say: key prefixes, the Master record type, the lookups whose targets are the org's own objects, and the History and Share objects it makes (docs/explanation/design/project.md).

import { idSuffix, type ChildRelationship, type RecordType } from '@napex/apex-model';
import { PERSON_NAME_PARTS, hasShareTable, isShareableCustom } from '@napex/org/records';
import type { FieldSchema, OrgSettings, SObjectSchema } from '@napex/schema';

const ALPHABET = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';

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

export function keyPrefixes(objects: SObjectSchema[], taken: Iterable<string>): Map<string, string> {
  const used = new Set([...taken, ...objects.flatMap((o) => (o.keyPrefix ? [o.keyPrefix] : []))].map((p) => p.toLowerCase()));
  const out = new Map<string, string>();
  for (const o of objects.filter((x) => !x.keyPrefix).sort((a, b) => a.name.toLowerCase().localeCompare(b.name.toLowerCase()))) {
    const { lead, free } = prefixStart(o.name);
    const space = ALPHABET.length ** free;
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

const MASTER_THE_STANDARD_SCHEMA_LACKS = new Set([
  'AIInsightAction AIInsightFeedback AIInsightReason AIInsightValue AiJobRun AIRecordInsight AnalyticsUserAttrFuncTkn Announcement ApiAnomalyEventStore',
  'AppAnalyticsQueryRequest AsyncOperationLog CalendarView CollaborationGroup CollaborationGroupRecord ConversationApiLog ConversationApiLogObjSum',
  'CredentialStuffingEventStore DevopsEnvDeployment DevopsEnvDeploymentMbr DevopsEnvironment DevopsRequestInfo EntitlementContact EventRelayFeedback ExpressionFilter',
  'ExpressionFilterCriteria ExtlRecShrStagedRecord FileSearchActivity FlowOrchestration FlowOrchestrationVersion FlowRecord FlowRecordElement FlowRecordElementOccurrence',
  'FlowRecordRelation FlowRecordVersion FlowRecordVersionOccurrence FlowStageRelation FlowTestResult GisPrvdCnctrJobObjRun GuestUserAnomalyEventStore ListEmail',
  'ListEmailIndividualRecipient ListEmailRecipientSource ListEmailSentResult LoginAnomalyEventStore MacroInstruction MacroUsage MessagingSessionMetrics MlFeatureValueMetric',
  'MLModel MLModelFactor MLModelFactorComponent MLModelMetric ObjectMilestonePauseTime OrgMetric OrgMetricScanSummary PaymentGatewayLog PrivacyJobSession',
  'PrivacyObjectSession PrivacyPolicy PrivacySessionRecordFailure PromptAction PromptError QuickTextUsage RecommendationResponse ReportAnomalyEventStore',
  'ReportHierarchyObjectField RetentionStoreUsage SearchPromotionRule SecurityHealthCheckAlertRecipient SecurityHealthCheckResult ServiceSetupProvisioning',
  'SessionHijackingEventStore SetupAssistantStep SfdcPartnerSbscrOffer SfdcPartnerSbscrOfferItem TableauHostMapping UniversalAnomalyEventStore UserEmailPreferredPerson',
  'UserLocalWebServerIdentity WorkAccess WorkCapacityAvailability WorkCapacityLimit WorkCapacityUsage WorkDemographic WorkforceCapacity WorkforceCapacityUnit WorkloadUnit',
].flatMap((names) => names.split(' ')));

export function withMaster(name: string, recordTypes: readonly RecordType[] | undefined, standard: boolean): readonly RecordType[] | undefined {
  if (!recordTypes?.length && !/__c$/i.test(name) && !MASTER_THE_STANDARD_SCHEMA_LACKS.has(name)) return standard ? [] : recordTypes;
  const own = (recordTypes ?? []).filter((r) => !r.master);
  return [...own, own.length ? MASTER : { ...MASTER, default: true }];
}

const namePart = (name: string, label: string): FieldSchema => ({ name, label, type: 'string', length: 40, nillable: true, createable: true, updateable: true, compoundFieldName: 'Name' });

export function withNameParts(o: SObjectSchema, settings: Pick<OrgSettings, 'middleNames' | 'nameSuffixes'>): SObjectSchema {
  if (![...PERSON_NAME_PARTS.keys()].some((name) => name.toLowerCase() === o.name.toLowerCase())) return o;
  const parts: [boolean | undefined, FieldSchema, after: string][] = [
    [settings.middleNames, namePart('MiddleName', 'Middle Name'), 'FirstName'],
    [settings.nameSuffixes, namePart('Suffix', 'Suffix'), 'LastName'],
  ];
  return parts.reduce((shaped, [on, field, after]) => {
    if (!on || shaped.fields.some((f) => f.name === field.name)) return shaped;
    const at = shaped.fields.findIndex((f) => f.name === after);
    return { ...shaped, fields: at < 0 ? [...shaped.fields, field] : [...shaped.fields.slice(0, at + 1), field, ...shaped.fields.slice(at + 1)] };
  }, o);
}

function recordTypeId(object: string, developerName: string): string {
  const n = hash(`${object}.${developerName}`);
  const id15 = `012${ALPHABET[(n >>> 25) % 36]}0${String(n % 10 ** 7).padStart(7, '0')}${ALPHABET[(n >>> 20) % 36]}${ALPHABET[(n >>> 15) % 36]}${ALPHABET[(n >>> 10) % 36]}`;
  return id15 + idSuffix(id15);
}

export function withCustomMetadataIds<R extends Record<string, string | number | boolean | null>>(type: string, keyPrefix: string, records: R[]): R[] {
  return records.map((r) => {
    if (r.Id) return r;
    const id15 = `${keyPrefix}SB2${String(hash(`${type}.${r.NamespacePrefix ? `${r.NamespacePrefix}__` : ''}${String(r.DeveloperName)}`) % 10 ** 8).padStart(9, '0')}`;
    return { ...r, Id: id15 + idSuffix(id15) };
  });
}

export function withRecordTypeIds(object: string, recordTypes: readonly RecordType[] | undefined): readonly RecordType[] | undefined {
  return recordTypes?.map((r) => (r.id || r.master ? r : { ...r, id: recordTypeId(object, r.developerName) }));
}

export function recordTypeRows(o: SObjectSchema): Record<string, string | boolean | null>[] {
  return (o.recordTypes ?? []).filter((r) => !r.master && r.id).map((r) => ({ Id: r.id!, DeveloperName: r.developerName, Name: r.name, SobjectType: o.name, IsActive: !!r.active, NamespacePrefix: null, Description: null }));
}

type PlatformChild = [child: string, field: string, relationship: string | undefined, cascade: boolean];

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

const ACTIVITY_CHILDREN: PlatformChild[] = [
  ['Task', 'WhatId', 'Tasks', true],
  ['Event', 'WhatId', 'Events', true],
  ['ActivityHistory', 'WhatId', 'ActivityHistories', true],
  ['OpenActivity', 'WhatId', 'OpenActivities', true],
  ['EmailMessage', 'RelatedToId', 'Emails', false],
  ['OutgoingEmail', 'RelatedToId', undefined, false],
];

const AUDITED = ['CreatedById', 'LastModifiedById', 'OwnerId'];

export function platformParentChildren(name: string, custom: readonly SObjectSchema[]): ChildRelationship[] {
  if (name === 'UserRecordAccess') return custom.filter((o) => !o.customSetting && /__c$/i.test(o.name)).map((o) => ({ childSObject: o.name, field: 'UserRecordAccessId' }));
  if (name !== 'User' && name !== 'Group') return [];
  return custom.filter((o) => !o.customSetting).flatMap((o): ChildRelationship[] => {
    const stem = o.name.slice(0, -'__c'.length);
    const shared = /__c$/i.test(o.name) && hasShareTable(o);
    const share: ChildRelationship[] = shared ? [{ childSObject: `${stem}__Share`, field: 'UserOrGroupId', cascadeDelete: true }] : [];
    if (name === 'Group') return share;
    const audited = o.fields.filter((f) => AUDITED.includes(f.name) && f.referenceTo?.includes('User')).map((f) => ({ childSObject: o.name, field: f.name }));
    return [
      ...audited,
      ...share,
      ...(shared ? [{ childSObject: `${stem}__Share`, field: 'LastModifiedById' }] : []),
      ...(o.history ? [{ childSObject: `${stem}__History`, field: 'CreatedById' }] : []),
    ];
  });
}

export function withPlatformChildren(o: SObjectSchema, children: readonly ChildRelationship[] | undefined): readonly ChildRelationship[] | undefined {
  if (!/__c$/i.test(o.name) || o.customSetting) return children;
  const stem = o.name.slice(0, -'__c'.length);
  const added: PlatformChild[] = [
    ...CUSTOM_CHILDREN,
    ...(o.activities ? ACTIVITY_CHILDREN : []),
    ...(o.history ? [[`${stem}__History`, 'ParentId', 'Histories', true] as PlatformChild] : []),
    ...(hasShareTable(o) ? [[`${stem}__Share`, 'ParentId', 'Shares', true] as PlatformChild] : []),
  ];
  const have = new Set((children ?? []).filter((r) => r.relationshipName).map((r) => r.relationshipName!.toLowerCase()));
  return [
    ...(children ?? []),
    ...added
      .filter(([, , name]) => !name || !have.has(name.toLowerCase()))
      .map(([childSObject, field, relationshipName, cascade]) => ({ childSObject, field, ...(relationshipName && { relationshipName }), ...(cascade && { cascadeDelete: true as const }) })),
  ];
}

const byCodeUnit = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

export function withMetadataChildren(o: SObjectSchema, children: readonly ChildRelationship[] | undefined): readonly ChildRelationship[] | undefined {
  if (!/__mdt$/i.test(o.name) || o.partial) return children;
  return (children ?? []).map((c) => ({ ...c, restrictedDelete: true as const })).sort((a, b) => byCodeUnit(a.childSObject, b.childSObject) || byCodeUnit(a.field!, b.field!));
}

export interface OrgTargets {
  activities: string[];
  attachable: string[];
}

export function orgTargets(source: SObjectSchema[]): OrgTargets {
  const custom = source.filter((o) => /__c$/i.test(o.name));
  return { activities: custom.filter((o) => o.activities).map((o) => o.name), attachable: custom.map((o) => o.name) };
}

const ATTACHABLE_LOOKUPS = ['contentdocumentlink.linkedentityid', 'contentversion.firstpublishlocationid', 'note.parentid', 'attachment.parentid'];
const ACTIVITY_LOOKUPS = ['task.whatid', 'event.whatid', 'emailmessage.relatedtoid'];
const SERIES_LOOKUPS = ['activityrecurrence2.whatid', 'activityrecurrence2exception.whatid'];

export function withOrgTargets(name: string, fields: readonly FieldSchema[], targets: OrgTargets): readonly FieldSchema[] {
  return fields.map((f) => {
    const key = `${name}.${f.name}`.toLowerCase();
    const series = SERIES_LOOKUPS.includes(key);
    const extra = series || ATTACHABLE_LOOKUPS.includes(key) ? targets.attachable : ACTIVITY_LOOKUPS.includes(key) ? targets.activities : [];
    if (!extra.length || !f.referenceTo) return f;
    const referenceTo = [...f.referenceTo, ...extra.filter((t) => !f.referenceTo!.includes(t))];
    return { ...f, referenceTo: series ? referenceTo.sort() : referenceTo };
  });
}

const FEATURE_WRITABLE = ['emailmessage.isexternallyvisible'];

const STANDARD_SHARES = new Set(['AccountShare', 'OpportunityShare', 'CaseShare', 'LeadShare', 'ContactShare']);

export function withShareCascade(name: string, fields: readonly FieldSchema[]): readonly FieldSchema[] {
  if (!STANDARD_SHARES.has(name)) return fields;
  const parent = `${name.slice(0, -'Share'.length)}Id`;
  return fields.map((f) => (f.name === parent ? { ...f, cascadeDelete: true, cascadeUndescribed: true } : f));
}

export function withFeatureWritable(name: string, fields: readonly FieldSchema[]): readonly FieldSchema[] {
  return fields.map((f) => (FEATURE_WRITABLE.includes(`${name}.${f.name}`.toLowerCase()) ? { ...f, createable: true, updateable: true } : f));
}

const audit = (n: string, label: string, type: string, referenceTo?: string): FieldSchema => ({ name: n, label, type, defaultedOnCreate: true, ...(referenceTo && { referenceTo: [referenceTo], relationshipName: n.slice(0, -2) }) });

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
      { ...audit('CreatedById', 'Created By ID', 'reference', 'User'), namePointing: true },
      audit('CreatedDate', 'Created Date', 'datetime'),
      { name: 'Field', label: 'Field', type: 'picklist', length: 255, restrictedPicklist: true },
      { name: 'DataType', label: 'Data Type', type: 'string', length: 255, nillable: true },
      { name: 'OldValue', label: 'Old Value', type: 'anyType', nillable: true },
      { name: 'NewValue', label: 'New Value', type: 'anyType', nillable: true },
    ],
  };
}

function shareOf(parent: SObjectSchema, name: string, cause: FieldSchema): SObjectSchema {
  return {
    name,
    label: `Share: ${parent.label}`,
    labelPlural: `Share: ${parent.label}`,
    custom: true,
    queryable: true,
    createable: true,
    updateable: true,
    deletable: true,
    childRelationships: [],
    recordTypes: [],
    fields: [
      { name: 'Id', label: 'Custom Object Share ID', type: 'id', defaultedOnCreate: true, idLookup: true },
      { name: 'ParentId', label: 'Parent ID', type: 'reference', createable: true, cascadeDelete: true, cascadeUndescribed: true, referenceTo: [parent.name], relationshipName: 'Parent' },
      { name: 'UserOrGroupId', label: 'User/Group ID', type: 'reference', createable: true, referenceTo: ['Group', 'User'], relationshipName: 'UserOrGroup', namePointing: true },
      { name: 'AccessLevel', label: 'Custom Object Access', type: 'picklist', length: 40, createable: true, updateable: true, restrictedPicklist: true, picklist: [['Read', 'Read Only'], ['Edit', 'Read/Write'], ['All', 'Owner']].map(([value, label]) => ({ value: value!, label: label!, active: true })) },
      { ...cause, picklist: [...(parent.sharingReasons ?? []), ...(cause.picklist ?? [])] },
      audit('LastModifiedDate', 'Last Modified Date', 'datetime'),
      audit('LastModifiedById', 'Last Modified By ID', 'reference', 'User'),
      audit('IsDeleted', 'Deleted', 'boolean'),
    ],
  };
}

export function unsettledShares(source: SObjectSchema[]): Map<string, string> {
  const names = new Set(source.map((o) => o.name.toLowerCase()));
  const open = source.filter((o) => isShareableCustom(o) && !o.sharingModel && !hasShareTable(o));
  return new Map(open.map((o) => [`${o.name.slice(0, -'__c'.length)}__share`.toLowerCase(), o.name] as const).filter(([share]) => !names.has(share)));
}

export function implicitObjects(source: SObjectSchema[], shareCause: () => FieldSchema): SObjectSchema[] {
  const names = new Set(source.map((o) => o.name.toLowerCase()));
  const out: SObjectSchema[] = [];
  for (const o of source.filter(isShareableCustom)) {
    const stem = o.name.slice(0, -'__c'.length);
    if (o.history && !names.has(`${stem}__history`.toLowerCase())) out.push(historyOf(o, `${stem}__History`));
    if (hasShareTable(o) && !names.has(`${stem}__share`.toLowerCase())) out.push(shareOf(o, `${stem}__Share`, shareCause()));
  }
  return out;
}
