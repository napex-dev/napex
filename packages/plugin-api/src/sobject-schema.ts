// What Napex knows of an org's SObject types: a type's describe, its fields, the rules a save runs (validation, duplicate, workflow), and the schema that holds them. Each shape is declared here once (docs/explanation/design/project.md).

import type { EmailAlert } from './flows.ts';
import type { OrgSettings } from './org-settings.ts';

/**
 * An SObject type. Flags that are false and values that are null are left out.
 * The mirror's object files (docs/explanation/design/project.md) have this shape and the facts only
 * a schema build needs, which is why the field type is a parameter.
 */
export interface SObjectDescribe<F extends FieldDescribe = FieldDescribe> {
  /** The API name with the org's spelling: "Account", "Widget__c". */
  name: string;
  /** The namespace of the project's own package (`namespace` in sfdx-project.json): its members are named bare, and its code may write them with this prefix too (`own__Name__c`). */
  ownNamespace?: string;
  /** The first three characters of the object's record Ids: `001` for Account. */
  keyPrefix?: string;
  label?: string;
  /** The plural label: `Accounts`. */
  labelPlural?: string;
  /** A platform event whose `publishBehavior` is PublishImmediately, read from source. */
  publishImmediately?: true;
  /** The object's labels by language (`es`, `en_GB`), from source `objectTranslations`: the labels a describe gives a user of that language. */
  translations?: Record<string, ObjectTranslation>;
  /** Read from source: the names of the fields with `trackHistory`, whose changes a save writes to the object's history (stdlib order-of-execution/field-history.ts). */
  trackedFields?: readonly string[];
  /** A custom object whose source has `enableFeeds` (case describe/124). */
  feedEnabled?: true;
  custom?: true;
  /** The describe's access flags (`isQueryable()`...). */
  queryable?: true;
  createable?: true;
  updateable?: true;
  deletable?: true;
  searchable?: true;
  /** The object's default internal access, as its source or the standard schema says: `Private`, `Read`, `ReadWrite`, `ControlledByParent`... (docs/explanation/design/access.md). */
  sharingModel?: string;
  /** The object's default access for external users, as its source says (`externalSharingModel`); the org adds `<Name>__Share` when this or `sharingModel` is Private or Read. */
  externalSharingModel?: string;
  /** A custom setting (`Sb_Hier__c`, `Sb_List__c`): its records are read through the type's static methods. */
  customSetting?: true;
  /** The record types, Master included, when the schema was built from an org. */
  recordTypes?: readonly RecordType[];
  /** The object's field sets, read from source, in file order; none when the object has none or its schema comes from elsewhere (case describe/102). */
  fieldSets?: readonly FieldSet[];
  /** A field not listed may exist: a standard object built from source, or an object whose EntityParticle rows could not be read. */
  partial?: true;
  /** A standard object the source customizes and the standard schema lacks: a run that reaches it is a Gap (docs/explanation/design/project.md); `check` lists it as missing. */
  missingFromStandard?: true;
  fields: readonly F[];
  /** Only some child relationships are listed (built from source, where the platform's are unknown): a name not listed may be one. */
  partialChildren?: true;
  /** Child records by relationship name: `Contacts` on Account. */
  childRelationships?: readonly ChildRelationship[];
  /** The object's active validation rules from the source folders, in the order the org reports their errors (docs/explanation/design/saves.md). */
  validationRules?: readonly ValidationRule[];
  /** The active duplicate rules a record of this object is checked against when it is saved. */
  duplicateRules?: readonly DuplicateRule[];
  /** The active matching rules that find records of this object; duplicate rules name them. */
  matchingRules?: readonly MatchingRule[];
  /** The object's active workflow rules in the source folders, run by the workflow rules phase. */
  workflowRules?: readonly WorkflowRule[];
  /** The object's workflow field updates, which the rules' actions name. */
  workflowFieldUpdates?: readonly WorkflowFieldUpdate[];
  /** The object's workflow tasks, which the rules' `Task` actions name. */
  workflowTasks?: readonly WorkflowTask[];
  /** Lead only: the custom lead fields a conversion copies to the account, contact and opportunity it makes (`LeadConvertSettings` source, case dml/342). */
  leadConvertMappings?: readonly LeadConvertMapping[];
  /** The object's active record-triggered flows in the source folders. They do not run: a save of an event one runs on stops with a Gap. */
  recordFlows?: readonly RecordFlow[];
  /** The object's email alerts in the source folders, which a flow's Email Alert action sends. */
  emailAlerts?: readonly EmailAlert[];
  /** The object's sharing rules from the source folders (docs/explanation/design/access.md). */
  sharingRules?: readonly SharingRule[];
}

/** An object's labels in one language: its own, and its fields' by field name. */
export interface ObjectTranslation {
  label?: string;
  labelPlural?: string;
  fields?: Record<string, string>;
}

export interface RecordType {
  developerName: string;
  name: string;
  /** The org's record type Id; unknown when built from source. */
  id?: string;
  active?: true;
  master?: true;
  /** The default for the user who built the schema. */
  default?: true;
  /** A record type of source that neither the Admin profile nor a permission set of the running user assigns: that user cannot use it (case dml/503). */
  unassigned?: true;
  /**
   * A record type of source in a project whose source assigns none at all: an insert may name it, and is given no record type it does not name, as the org
   * does after a plain deploy (case dml/503). Whether the org's admin assigns it is unknown.
   */
  unstated?: true;
  /** Read from source: the picklist value this record type marks as default, by picklist field API name (case dml/271). */
  picklistDefaults?: Readonly<Record<string, string>>;
  /** Read from source: the picklist values this record type assigns, by picklist field API name. */
  picklistValues?: Readonly<Record<string, readonly string[]>>;
}

/** A field set: its name, label, description and the displayed fields in order. */
export interface FieldSet {
  name: string;
  /** The namespace of the library whose source holds it: another set than the project's of its name. */
  namespace?: string;
  label: string;
  description?: string;
  fields: readonly { field: string; required: boolean }[];
}

export interface ChildRelationship {
  childSObject: string;
  /** The child's field that points at the object. */
  field: string;
  relationshipName?: string;
  cascadeDelete?: true;
  restrictedDelete?: true;
}

/** A lead field a conversion copies to a field of the record it makes. */
export interface LeadConvertMapping {
  /** The object the field is copied to: Account, Contact or Opportunity. */
  output: string;
  from: string;
  to: string;
}

/** A group, role or all-internal-users party a sharing rule reads from or shares to: `kind` is the metadata element (`group`, `role`, `roleAndSubordinates`...), `name` the group's or role's DeveloperName. */
export interface SharingParty {
  kind: string;
  name: string;
}

/** A sharing rule of an object: an owner-based rule gives the records owned by `from` to `to` at the access level; a criteria-based one is read and not applied (docs/explanation/design/access.md). */
export interface SharingRule {
  type: 'owner' | 'criteria';
  name: string;
  access: string;
  from?: SharingParty;
  to: SharingParty;
}

/** An active record-triggered flow, as far as a save needs it: when it runs (before the record is saved or after) and on which saves. Its entry filters are not read: it may run for any record. */
export interface RecordFlow {
  name: string;
  phase: 'before' | 'after';
  on: readonly ('insert' | 'update' | 'delete')[];
}

/** An active workflow rule, as a save needs it (docs/explanation/design/saves.md): when it is evaluated, its criteria (a formula, or criteria items with a filter logic) and its actions. */
export interface WorkflowRule {
  name: string;
  /** When it is evaluated: `onCreateOnly`, `onCreateOrTriggeringUpdate` or `onAllChanges`. */
  trigger: string;
  formula?: string;
  items?: readonly { field: string; operation: string; value: string }[];
  /** The filter logic of the items: `1 AND (2 OR 3)`. */
  filter?: string;
  /** Its immediate actions, by kind (`FieldUpdate`, `Alert`, `Task`, `OutboundMessage`...) and name. */
  actions?: readonly { type: string; name: string }[];
  /** It has time-dependent actions. */
  timed?: true;
}

/** A workflow field update: the field it sets and how its value is made. */
export interface WorkflowFieldUpdate {
  name: string;
  field: string;
  /** `Literal`, `Formula`, `Null`, `NextValue`, `PreviousValue` or `LookupValue`. */
  operation: string;
  literal?: string;
  formula?: string;
  /** The record a lookup update sets the field to: its name, and its kind (`Queue`, `User`, `RecordType`). */
  lookup?: { value: string; type: string };
  /** Run the object's rules again when it changes the field. */
  reevaluate?: true;
}

/** A workflow task a rule's `Task` action makes. */
export interface WorkflowTask {
  name: string;
  subject?: string;
  description?: string;
  status?: string;
  priority?: string;
  /** Days from the day the rule fires to the task's due date. */
  dueDateOffset?: number;
  /** Who the task is for: `owner`, `user`, `role`, `creator`. */
  assignedToType?: string;
  /** A due date counted from a date field of the record rather than from the day the rule fires. */
  offsetFromField?: string;
}

/** An active validation rule: a save is refused with `message` when `formula` is true. */
export interface ValidationRule {
  /** The rule's name; `ns__Name` for a package's rule. */
  name: string;
  formula: string;
  message: string;
  /** The field the error names; none for a rule shown at the top of the page. */
  field?: string;
}

/** An active duplicate rule, as its metadata gives it. */
export interface DuplicateRule {
  name: string;
  /** `Block` or `Allow`. */
  onInsert: string;
  onUpdate: string;
  /** What an `Allow` action also does: `Alert`, `Report`. */
  operationsOnInsert?: readonly string[];
  operationsOnUpdate?: readonly string[];
  alertText?: string;
  sortOrder?: number;
  /** Conditions on the saved record (duplicateRuleFilter), in the order the rule numbers them, combined by `filterLogic` or all of them (cases dml/253, 306). */
  filter?: readonly { field: string; operation: DuplicateFilterOperation; value: string }[];
  /** `(1 AND 2) OR 3` over the conditions by position; none means every condition. */
  filterLogic?: string;
  /** The rule has other conditions on which records it checks (an operation such as `within`). They are not kept: such a rule is a gap. */
  filtered?: true;
  /** The matching rules it runs, each on the object it finds records of. `mapped`: fields are mapped from another object (a Lead rule that finds Contacts). */
  matchRules: readonly { object: string; name: string; mapped?: true }[];
}

/** The operations of a duplicate rule's filter that the org's metadata allows and a recording covers (`within` is not one of them). */
export type DuplicateFilterOperation = 'equals' | 'notEqual' | 'startsWith' | 'contains' | 'notContain' | 'lessThan' | 'greaterThan' | 'lessOrEqual' | 'greaterOrEqual';

/** An active matching rule: its items, combined by `filterLogic`, or all of them. */
export interface MatchingRule {
  name: string;
  label?: string;
  /** `1 AND (2 OR 3)` over the items by position; none means every item. */
  filterLogic?: string;
  items: readonly { field: string; method: string; blank?: string }[];
}

/** The filter of a lookup field: its items, the logic over their numbers (all of them without one) and the message a refusal gives. */
export interface LookupFilter {
  items: readonly LookupFilterItem[];
  logic?: string;
  message?: string;
}

export interface LookupFilterItem {
  /** `Object.Field` of the record the lookup names, or `$Source.Field` of the record being saved. */
  field: string;
  operation: string;
  value?: string;
  valueField?: string;
}

/** A roll-up summary field's definition: the child object, its lookup to this object, the operation, the child field it folds and the filters (ANDed). */
export interface Rollup {
  op: 'count' | 'sum' | 'min' | 'max';
  /** The child object. */
  child: string;
  /** The child's field that points at this object. */
  field: string;
  /** The child's field it folds; none for count. */
  summarized?: string;
  filters?: readonly RollupFilter[];
  /** A field the platform keeps as a roll-up, which SOQL groups by as it does a stored field. */
  groupable?: true;
}

export interface RollupFilter {
  /** The child's field. */
  field: string;
  /** equals, notEqual, lessThan, greaterThan, lessOrEqual, greaterOrEqual, contains, notContain, startsWith, includes, excludes, within. */
  operation: string;
  value?: string;
  /** A field of the child the value is read from, in place of `value`. */
  valueField?: string;
}

/** A field, with the describe's names and types. */
export interface FieldDescribe<P extends PicklistValue = PicklistValue> {
  name: string;
  label?: string;
  /** The field's help text; a field of source without one has none (case describe/101). The standard schema does not carry it. */
  inlineHelpText?: string;
  /** The field's describe is its source's, so no `inlineHelpText` means no help text. */
  fromSource?: true;
  /** The describe's type: `string`, `int`, `currency`, `reference`, ... */
  type: string;
  /** Text fields: the most characters a value may have. */
  length?: number;
  /** Number fields: the total digits (`getPrecision()`). */
  precision?: number;
  /** Number fields: digits after the decimal point. */
  scale?: number;
  nillable?: true;
  createable?: true;
  updateable?: true;
  defaultedOnCreate?: true;
  calculated?: true;
  /** A formula field's formula (docs/explanation/design/data.md). */
  formula?: string;
  /**
   * How the formula reads blank number fields: as 0 or as blank. The describe does not say;
   * the mirror reads it from the Tooling API (CustomField.Metadata.formulaTreatBlanksAs) or from source.
   * Missing when it could not be read, which is read as BlankAsBlank, the org's default.
   */
  formulaTreatBlanksAs?: 'BlankAsZero' | 'BlankAsBlank';
  /** A roll-up summary field (docs/explanation/design/data.md): SOQL computes its value from the child rows when it reads it. The describe says only `calculated`; the mirror reads this from the Tooling API (CustomField.Metadata.summary*) or from source. */
  rollup?: Rollup;
  /** A required lookup filter: a save is refused when the record the lookup names does not meet it. The mirror reads it from source. */
  lookupFilter?: LookupFilter;
  custom?: true;
  externalId?: true;
  unique?: true;
  caseSensitive?: true;
  autoNumber?: true;
  /** An auto number's display format (`REF-{000000}`), from source; the describe does not say. Without it the number has no known value. */
  displayFormat?: string;
  /** The number an auto number starts counting from, from source. */
  startingNumber?: number;
  idLookup?: true;
  nameField?: true;
  /** For a lookup: the objects it may point to. */
  referenceTo?: readonly string[];
  /** For a lookup: the name of the parent record's field, `Account` for `AccountId`. */
  relationshipName?: string;
  /** A master-detail field: deleting the parent deletes this record. */
  cascadeDelete?: true;
  /** A checkbox's value on insert when none is set. */
  defaultValue?: string | number | boolean;
  /** A custom field's default as the formula text the metadata holds: `'standard'`, `5`. */
  defaultValueFormula?: string;
  /** A picklist's entries, in the org's order. */
  picklist?: readonly P[];
  restrictedPicklist?: true;
  dependentPicklist?: true;
  /**
   * The org has the field, but the describe of the user who built the mirror
   * does not show it (field-level security, or a field the API never shows). From EntityParticle.
   * Classes compile against it; anonymous Apex run as that user does not (docs/explanation/design/language.md).
   */
  hidden?: true;
}

export interface PicklistValue {
  value: string;
  label: string;
  active?: true;
  default?: true;
}

/** A custom metadata record: API field name to value, DeveloperName and MasterLabel included. */
export type CustomMetadataRecord = Record<string, string | number | boolean | null>;

/** A Platform Cache partition of the project's source (`*.cachePartition-meta.xml`): its namespace (`local` for the project's own), name and the capacity each cache type is allocated, in MB. */
export interface CachePartition {
  namespace: string;
  name: string;
  isDefault: boolean;
  orgCapacity: number;
  sessionCapacity: number;
}

/** An org's schema: what the checker and the runtime ask of it. */
export interface OrgSchema {
  /** Whether a written type name may name a type of the org (an SObject, a platform type or an Apex class); false only when certain (docs/explanation/design/language.md). */
  mayBeType(name: string): boolean;
  /** The describe of an SObject type by case-insensitive name; undefined if the org has none, or it is not known (docs/explanation/design/language.md). `describing`: the caller only describes it, so an object the standard schema lacks is no Gap. */
  sobject(name: string, opts?: { describing?: true }): SObjectDescribe | undefined;
  /** The API names of every SObject the org has, as far as known. */
  sobjectNames(): readonly string[];
  /** The SObject whose record Ids start with a key prefix (`001` → Account), if known. */
  sobjectByKeyPrefix(prefix: string): SObjectDescribe | undefined;
  /** The records of a custom metadata type (`Widget__mdt`): field API name to value. */
  customMetadata(type: string): readonly Readonly<CustomMetadataRecord>[];
  /** The org's My Domain host (`acme.my.salesforce.com`), if known. */
  orgDomain(): string | undefined;
  /** The org's settings: each true, false or unread (docs/explanation/design/saves.md). */
  orgSettings(): OrgSettings;
  /** The Platform Cache partitions the project's source defines (docs/explanation/design/project.md). */
  cachePartitions(): readonly CachePartition[];
  /** The schema marks the fields the building user cannot see as `hidden` and the run models that user (a recorded org's schema, conformance): anonymous Apex does not see them, and describes and required-field checks leave them out. A project's schema has no building user: its hidden marks are not applied (docs/explanation/design/project.md). */
  hidesFields?: true;
}
