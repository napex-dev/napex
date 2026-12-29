// What Napex knows of an org's SObject types: a type's describe, its fields, the rules a save runs (validation, duplicate, workflow), and the schema that holds them. Each shape is declared here once (docs/explanation/design/project.md).

import type { OrgSettings } from './org-settings.ts';

export type DmlOperation = 'insert' | 'update' | 'upsert' | 'delete' | 'undelete';

export interface SObjectDescribe<F extends FieldDescribe = FieldDescribe> {
  name: string;
  ownNamespace?: string;
  keyPrefix?: string;
  label?: string;
  labelPlural?: string;
  publishImmediately?: true;
  translations?: Record<string, ObjectTranslation>;
  trackedFields?: readonly string[];
  feedEnabled?: boolean;
  unrecordedSettings?: boolean;
  custom?: true;
  queryable?: true;
  createable?: true;
  updateable?: true;
  deletable?: true;
  searchable?: true;
  sharingModel?: string;
  externalSharingModel?: string;
  customSetting?: true;
  recordTypes?: readonly RecordType[];
  recordTypeAccess?: RecordTypeAccess;
  fieldSets?: readonly FieldSet[];
  partial?: true;
  tabbed?: true;
  describeFacts?: DescribeFacts;
  refusedDml?: readonly DmlOperation[];
  missingFromStandard?: true;
  describedOnly?: true;
  fields: readonly F[];
  partialChildren?: true;
  childRelationships?: readonly ChildRelationship[];
  validationRules?: readonly ValidationRule[];
  duplicateRules?: readonly DuplicateRule[];
  matchingRules?: readonly MatchingRule[];
  workflowRules?: readonly WorkflowRule[];
  workflowFieldUpdates?: readonly WorkflowFieldUpdate[];
  workflowTasks?: readonly WorkflowTask[];
  leadConvertMappings?: readonly LeadConvertMapping[];
  recordFlows?: readonly RecordFlow[];
  assignmentRules?: readonly EntryRule[];
  autoResponseRules?: readonly EntryRule[];
  escalationRules?: readonly EntryRule[];
  processes?: readonly Process[];
  entitlementProcesses?: readonly EntitlementProcess[];
  eventProcesses?: readonly Process[];
  eventFlows?: readonly EventFlow[];
  emailAlerts?: readonly EmailAlert[];
  sharingRules?: readonly SharingRule[];
}

export type DescribeWrite = 'create' | 'edit' | 'delete';

export interface DescribeFacts {
  flags: readonly string[];
  writes: readonly DescribeWrite[];
  urls: readonly (readonly [key: string, path: string])[];
  associateEntityType?: string;
  associateParentEntity?: string;
  implementedBy?: string;
  implementsInterfaces?: string;
  junctions?: readonly Required<Pick<ChildRelationship, 'childSObject' | 'field' | 'junctionIdListNames' | 'junctionReferenceTo'>>[];
}

export interface ObjectTranslation {
  label?: string;
  labelPlural?: string;
  fields?: Record<string, string>;
}

const LABELLED_KINDS = ['c', 'customSetting', 'e', 'history', 'mdt', 'share'] as const;

export type LabelledKind = (typeof LABELLED_KINDS)[number];

export interface StandardLabels {
  objects: Record<string, ObjectTranslation>;
  customKinds: Partial<Record<LabelledKind, ObjectTranslation>>;
}

export function labelledKind(name: string, customSetting: boolean): LabelledKind | undefined {
  if (customSetting) return 'customSetting';
  const suffix = name.slice(name.lastIndexOf('__') + 2).toLowerCase();
  return LABELLED_KINDS.find((kind) => kind === suffix);
}

export const labelledParent = (name: string): string | undefined => {
  const parent = /^(.+)__(?:share|history)$/i.exec(name)?.[1];
  return parent && `${parent}__c`;
};

export interface RecordType {
  developerName: string;
  name: string;
  id?: string;
  active?: true;
  master?: true;
  default?: true;
  unassigned?: true;
  unstated?: true;
  picklistDefaults?: Readonly<Record<string, string>>;
  picklistValues?: Readonly<Record<string, readonly string[]>>;
}

export interface RecordTypeAccess {
  source: readonly string[];
  profiles: Readonly<Record<string, { default?: string; visible: readonly string[] }>>;
  permissionSets: Readonly<Record<string, readonly string[]>>;
  configured: readonly string[];
}

export interface FieldSet {
  name: string;
  namespace?: string;
  label: string;
  description?: string;
  fields: readonly { field: string; required: boolean }[];
}

export interface ChildRelationship {
  childSObject: string;
  field: string;
  relationshipName?: string;
  cascadeDelete?: true;
  restrictedDelete?: true;
  junctionIdListNames?: readonly string[];
  junctionReferenceTo?: readonly string[];
}

export interface LeadConvertMapping {
  output: string;
  from: string;
  to: string;
}

export interface SharingParty {
  kind: string;
  name: string;
}

export interface SharingRule {
  type: 'owner' | 'criteria';
  name: string;
  access: string;
  from?: SharingParty;
  to: SharingParty;
}

export interface RecordFlow {
  name: string;
  phase: 'before' | 'after';
  on: readonly ('insert' | 'update' | 'delete')[];
}

export interface RuleCriteria {
  formula?: string;
  items?: readonly { field: string; operation: string; value: string }[];
  filter?: string;
}

export interface EntryRule {
  name: string;
  entries: readonly RuleCriteria[];
}

export interface Process {
  name: string;
  createOnly?: true;
}

export interface EntitlementProcess {
  name: string;
}

export interface EventFlow {
  name: string;
  asWorkflowUser?: true;
}

export interface WorkflowRule extends RuleCriteria {
  name: string;
  trigger: string;
  actions?: readonly { type: string; name: string }[];
  timed?: true;
}

export interface WorkflowFieldUpdate {
  name: string;
  field: string;
  operation: string;
  literal?: string;
  formula?: string;
  lookup?: { value: string; type: string };
  reevaluate?: true;
}

export interface WorkflowTask {
  name: string;
  subject?: string;
  description?: string;
  status?: string;
  priority?: string;
  dueDateOffset?: number;
  assignedToType?: string;
  offsetFromField?: string;
}

export interface ValidationRule {
  name: string;
  formula: string;
  message: string;
  field?: string;
}

export interface DuplicateRule {
  name: string;
  onInsert: string;
  onUpdate: string;
  operationsOnInsert?: readonly string[];
  operationsOnUpdate?: readonly string[];
  alertText?: string;
  sortOrder?: number;
  filter?: readonly { field: string; operation: DuplicateFilterOperation; value: string }[];
  filterLogic?: string;
  filtered?: true;
  matchRules: readonly { object: string; name: string; mapped?: true }[];
}

export type DuplicateFilterOperation = 'equals' | 'notEqual' | 'startsWith' | 'contains' | 'notContain' | 'lessThan' | 'greaterThan' | 'lessOrEqual' | 'greaterOrEqual';

export interface MatchingRule {
  name: string;
  label?: string;
  filterLogic?: string;
  items: readonly { field: string; method: string; blank?: string }[];
}

export interface LookupFilter {
  items: readonly LookupFilterItem[];
  logic?: string;
  message?: string;
}

export interface LookupFilterItem {
  field: string;
  operation: string;
  value?: string;
  valueField?: string;
}

export interface Rollup {
  op: 'count' | 'sum' | 'min' | 'max';
  child: string;
  field: string;
  summarized?: string;
  filters?: readonly RollupFilter[];
  groupable?: true;
}

export interface RollupFilter {
  field: string;
  operation: string;
  value?: string;
  valueField?: string;
}

export interface FieldDescribe<P extends PicklistValue = PicklistValue> {
  name: string;
  label?: string;
  inlineHelpText?: string;
  fromSource?: true;
  type: string;
  length?: number;
  precision?: number;
  digits?: number;
  scale?: number;
  nillable?: true;
  createable?: true;
  updateable?: true;
  defaultedOnCreate?: true;
  calculated?: true;
  formula?: string;
  formulaTreatBlanksAs?: 'BlankAsZero' | 'BlankAsBlank';
  rollup?: Rollup;
  lookupFilter?: LookupFilter;
  custom?: true;
  externalId?: true;
  unique?: true;
  caseSensitive?: true;
  autoNumber?: true;
  displayFormat?: string;
  startingNumber?: number;
  idLookup?: true;
  nameField?: true;
  compoundFieldName?: string;
  compoundFieldUnrecorded?: true;
  referenceTo?: readonly string[];
  relationshipName?: string;
  namePointing?: true;
  namePointingUnrecorded?: true;
  cascadeDelete?: true;
  cascadeUndescribed?: true;
  defaultValue?: string | number | boolean;
  defaultValueFormula?: string;
  picklist?: readonly P[];
  restrictedPicklist?: true;
  dependentPicklist?: true;
  hidden?: true;
  describeFlags?: string;
  relationshipOrder?: number;
  byteLength?: number;
  htmlFormatted?: true;
  restrictedDelete?: true;
  controllerName?: string;
  displayLocationInDecimal?: true;
  writeRequiresMasterRead?: true;
  filteredLookupInfo?: { controllingFields: readonly string[]; optionalFilter: boolean };
}

export interface PicklistValue {
  value: string;
  label: string;
  active?: true;
  default?: true;
  unlabeled?: true;
}

export type CustomMetadataRecord = Record<string, string | number | boolean | null>;

export interface CachePartition {
  namespace: string;
  name: string;
  isDefault: boolean;
  orgCapacity: number;
  sessionCapacity: number;
}

export interface SObjectLookup {
  describing?: true;
  unlisted?: true;
}

export interface PlatformMethod {
  static?: string[][];
  instance?: string[][];
}

export interface OrgSchema {
  mayBeType(name: string): boolean;
  platformMethod?(type: string, name: string): PlatformMethod | undefined;
  sobject(name: string, opts?: SObjectLookup): SObjectDescribe | undefined;
  sobjectNames(): readonly string[];
  sobjectByKeyPrefix(prefix: string): SObjectDescribe | undefined;
  customMetadata(type: string): readonly Readonly<CustomMetadataRecord>[];
  orgDomain(): string | undefined;
  orgSettings(): OrgSettings;
  cachePartitions(): readonly CachePartition[];
  standardLabels(language: string): StandardLabels | undefined;
  hidesFields?: true;
}

export interface EmailAlert {
  name: string;
  template?: string;
  templateInSource: boolean;
}

export const fieldLength = (f: Pick<FieldDescribe, 'type' | 'length'>): number => f.length ?? (/^(id|reference)$/i.test(f.type) ? 18 : /^multipicklist$/i.test(f.type) ? 4099 : /^picklist$/i.test(f.type) ? 255 : 0);

const THREE_BYTES_A_CHARACTER = new Set(['string', 'textarea', 'phone', 'email', 'url', 'picklist', 'combobox', 'encryptedstring', 'anytype']);
export function defaultByteLength(f: Pick<FieldDescribe, 'type' | 'length'>): number {
  const type = f.type.toLowerCase();
  if (type === 'id' || type === 'reference' || type === 'multipicklist') return fieldLength(f);
  return THREE_BYTES_A_CHARACTER.has(type) ? fieldLength(f) * 3 : 0;
}

export const DECIMAL_FIELD_TYPES: ReadonlySet<string> = new Set(['double', 'currency', 'percent']);
