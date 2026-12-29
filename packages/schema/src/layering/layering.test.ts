// How source layers (docs/explanation/design/project.md): one row for every attribute of the object schema, and folders read from files.

import { describe, expect, it } from 'vitest';
import { layerFolders, layerOnStandard, rulesOnDescribe, type SObjectSchema, type FolderContents } from '@napex/schema';
import { LAYER_RULES, type LayerRules } from './layering.ts';
import { schemaOf, xmlns } from '../../test/source-folder.ts';

type Value<K extends keyof SObjectSchema> = SObjectSchema[K] | undefined;

type Row<K extends keyof SObjectSchema> = [below: Value<K>, above: Value<K>, folder: Value<K>, standard: Value<K>, describe: Value<K>];

const everywhere = <T>(a: T, b: T, out: T): [T, T, T, T, T] => [a, b, out, out, out];
const set = <T>(a: T, b: T): [T, T, T, T, T] => [a, b, b, b, a];
const flag: [undefined, true, true, undefined, undefined] = [undefined, true, true, undefined, undefined];
const fact: [undefined, true, true, true, undefined] = [undefined, true, true, true, undefined];

const rule = (name: string, formula: string) => ({ name, formula, message: 'm' });
const duplicate = (name: string, onInsert: string) => ({ name, onInsert, onUpdate: 'Allow', matchRules: [] });
const matching = (name: string, label: string) => ({ name, label, items: [] });
const fieldSet = (name: string, label: string) => ({ name, label, fields: [] });
const workflowRule = (name: string, trigger: string) => ({ name, trigger });
const update = (name: string, literal: string) => ({ name, field: 'F__c', operation: 'Literal', literal });
const task = (name: string, subject: string) => ({ name, subject });
const flowOf = (name: string, phase: 'before' | 'after') => ({ name, phase, on: ['insert' as const] });
const entryRule = (name: string, filter: string) => ({ name, entries: [{ filter }] });
const automation = (name: string, _state: string) => ({ name });
const alert = (name: string, templateInSource: boolean) => ({ name, templateInSource });
const sharing = (type: 'owner' | 'criteria', name: string, access: string) => ({ type, name, access, to: { kind: 'group', name: 'g' } });
const field = (name: string, type: string) => ({ name, label: name, type, fromSource: true as const });
const recordType = (developerName: string, name: string) => ({ developerName, name });
const reason = (value: string) => ({ value, label: value, active: true as const });
const child = (childSObject: string, relationshipName: string, cascadeDelete?: true) => ({ childSObject, field: 'P__c', relationshipName, ...(cascadeDelete && { cascadeDelete }) });

const components = <T>(kept: T, old: T, replacement: T, added: T, out: T[]): [T[], T[], T[], T[], T[]] => everywhere([kept, old], [replacement, added], out);

const TABLE: { [K in keyof SObjectSchema]-?: Row<K> } = {
  name: ['X__c', 'x__c', 'X__c', 'X__c', 'X__c'],
  ownNamespace: ['a', 'b', 'b', 'a', 'a'],
  keyPrefix: ['a00', 'a01', 'a01', 'a00', 'a00'],
  label: ['Old', 'New', 'New', 'Old', 'Old'],
  labelPlural: ['Olds', 'News', 'News', 'Olds', 'Olds'],
  translations: [
    { es: { label: 'Uno', fields: { A__c: 'a', B__c: 'b' } } },
    { es: { labelPlural: 'Unos', fields: { B__c: 'B' } } },
    { es: { label: 'Uno', labelPlural: 'Unos', fields: { A__c: 'a', B__c: 'B' } } },
    { es: { label: 'Uno', labelPlural: 'Unos', fields: { A__c: 'a', B__c: 'B' } } },
    { es: { label: 'Uno', fields: { A__c: 'a', B__c: 'b' } } },
  ],
  publishImmediately: flag,
  feedEnabled: [flag[0], flag[1], flag[2], flag[1], flag[4]],
  custom: flag,
  queryable: flag,
  createable: flag,
  updateable: flag,
  deletable: flag,
  searchable: flag,
  unrecordedSettings: flag,
  customSetting: fact,
  activities: fact,
  history: fact,
  trackedFields: [['A__c'], ['B__c'], ['A__c', 'B__c'], ['A__c', 'B__c'], ['A__c']],
  sharingModel: set('Private', 'ReadWrite'),
  externalSharingModel: set('Private', 'Read'),
  sharingReasons: [[reason('A__c')], [reason('B__c')], [reason('A__c'), reason('B__c')], [reason('A__c'), reason('B__c')], [reason('A__c')]],
  recordTypes: [
    [recordType('Master', 'Master'), recordType('B', 'old')],
    [recordType('B', 'new'), recordType('A', 'added')],
    [recordType('A', 'added'), recordType('B', 'new'), recordType('Master', 'Master')],
    [recordType('Master', 'Master'), recordType('B', 'new'), recordType('A', 'added')],
    [recordType('Master', 'Master'), recordType('B', 'old')],
  ],
  recordTypeAccess: [
    { source: [], configured: [], profiles: {}, permissionSets: {} },
    { source: [], configured: [], profiles: {}, permissionSets: { Set: [] } },
    { source: [], configured: [], profiles: {}, permissionSets: { Set: [] } },
    { source: [], configured: [], profiles: {}, permissionSets: { Set: [] } },
    { source: [], configured: [], profiles: {}, permissionSets: { Set: [] } },
  ],
  fields: [
    [field('Kept__c', 'string'), field('B__c', 'string')],
    [field('b__c', 'double'), field('A__c', 'string')],
    [field('A__c', 'string'), field('Kept__c', 'string'), field('b__c', 'double')],
    [field('Kept__c', 'string'), field('b__c', 'double'), field('A__c', 'string')],
    [field('Kept__c', 'string'), field('B__c', 'string')],
  ],
  childRelationships: [
    [child('Kid__c', 'Kids__r')],
    [child('Kid__c', 'kids__r', true), child('Aunt__c', 'Aunts__r')],
    [child('Aunt__c', 'Aunts__r'), child('Kid__c', 'kids__r', true)],
    [child('Kid__c', 'kids__r', true), child('Aunt__c', 'Aunts__r')],
    [child('Kid__c', 'Kids__r')],
  ],
  partial: [true, undefined, undefined, undefined, true],
  partialChildren: [true, undefined, undefined, true, true],
  tabbed: fact,
  describeFacts: [{ flags: [], writes: ['create'], urls: [] }, { flags: [], writes: [], urls: [] }, { flags: [], writes: ['create'], urls: [] }, { flags: [], writes: ['create'], urls: [] }, { flags: [], writes: ['create'], urls: [] }],
  refusedDml: [['insert'], [], ['insert'], ['insert'], ['insert']],
  missingFromStandard: [true, undefined, undefined, true, true],
  describedOnly: [true, undefined, undefined, true, true],
  validationRules: components(rule('pkg__Kept', '1'), rule('pkg__B', 'old'), rule('b', 'new'), rule('A', '1'), [rule('A', '1'), rule('b', 'new'), rule('pkg__Kept', '1')]),
  duplicateRules: components(duplicate('Kept', 'Allow'), duplicate('B', 'Allow'), duplicate('B', 'Block'), duplicate('A', 'Allow'), [duplicate('A', 'Allow'), duplicate('B', 'Block'), duplicate('Kept', 'Allow')]),
  matchingRules: components(matching('Kept', 'k'), matching('B', 'old'), matching('B', 'new'), matching('A', 'a'), [matching('A', 'a'), matching('B', 'new'), matching('Kept', 'k')]),
  fieldSets: components(fieldSet('Kept', 'k'), fieldSet('B', 'old'), fieldSet('B', 'new'), fieldSet('A', 'a'), [fieldSet('A', 'a'), fieldSet('B', 'new'), fieldSet('Kept', 'k')]),
  workflowRules: components(workflowRule('Kept', 'onAllChanges'), workflowRule('B', 'onCreateOnly'), workflowRule('B', 'onAllChanges'), workflowRule('A', 'onAllChanges'), [workflowRule('Kept', 'onAllChanges'), workflowRule('B', 'onAllChanges'), workflowRule('A', 'onAllChanges')]),
  workflowFieldUpdates: components(update('Kept', 'k'), update('B', 'old'), update('B', 'new'), update('A', 'a'), [update('Kept', 'k'), update('B', 'new'), update('A', 'a')]),
  workflowTasks: components(task('Kept', 'k'), task('B', 'old'), task('B', 'new'), task('A', 'a'), [task('Kept', 'k'), task('B', 'new'), task('A', 'a')]),
  leadConvertMappings: components(
    { output: 'Account', from: 'K__c', to: 'K__c' },
    { output: 'Account', from: 'B__c', to: 'Old__c' },
    { output: 'Account', from: 'B__c', to: 'New__c' },
    { output: 'Contact', from: 'B__c', to: 'B__c' },
    [{ output: 'Account', from: 'K__c', to: 'K__c' }, { output: 'Account', from: 'B__c', to: 'New__c' }, { output: 'Contact', from: 'B__c', to: 'B__c' }],
  ),
  recordFlows: components(flowOf('Kept', 'before'), flowOf('B', 'before'), flowOf('B', 'after'), flowOf('A', 'before'), [flowOf('A', 'before'), flowOf('B', 'after'), flowOf('Kept', 'before')]),
  assignmentRules: components(entryRule('Kept', 'k'), entryRule('B', 'old'), entryRule('B', 'new'), entryRule('A', 'a'), [entryRule('Kept', 'k'), entryRule('B', 'new'), entryRule('A', 'a')]),
  autoResponseRules: components(entryRule('Kept', 'k'), entryRule('B', 'old'), entryRule('B', 'new'), entryRule('A', 'a'), [entryRule('Kept', 'k'), entryRule('B', 'new'), entryRule('A', 'a')]),
  escalationRules: components(entryRule('Kept', 'k'), entryRule('B', 'old'), entryRule('B', 'new'), entryRule('A', 'a'), [entryRule('Kept', 'k'), entryRule('B', 'new'), entryRule('A', 'a')]),
  entitlementProcesses: components(automation('Kept', 'k'), automation('B', 'old'), automation('B', 'new'), automation('A', 'a'), [automation('A', 'a'), automation('B', 'new'), automation('Kept', 'k')]),
  processes: components(automation('Kept', 'k'), automation('B', 'old'), automation('B', 'new'), automation('A', 'a'), [automation('A', 'a'), automation('B', 'new'), automation('Kept', 'k')]),
  eventProcesses: components(automation('Kept', 'k'), automation('B', 'old'), automation('B', 'new'), automation('A', 'a'), [automation('A', 'a'), automation('B', 'new'), automation('Kept', 'k')]),
  eventFlows: components(automation('Kept', 'k'), automation('B', 'old'), automation('B', 'new'), automation('A', 'a'), [automation('A', 'a'), automation('B', 'new'), automation('Kept', 'k')]),
  emailAlerts: components(alert('Kept', true), alert('B', false), alert('B', true), alert('A', true), [alert('A', true), alert('B', true), alert('Kept', true)]),
  sharingRules: components(sharing('criteria', 'B', 'Read'), sharing('owner', 'B', 'Read'), sharing('owner', 'B', 'Edit'), sharing('owner', 'A', 'Read'), [sharing('criteria', 'B', 'Read'), sharing('owner', 'B', 'Edit'), sharing('owner', 'A', 'Read')]),
};

const read = (objects: SObjectSchema[], more: Partial<FolderContents> = {}): FolderContents => ({ from: { source: 'memory' }, complete: false, objects, customMetadata: new Map(), switchedOff: new Map(), flowNames: [], objectFiles: new Set(), ...more });
const object = (more: Partial<SObjectSchema> = {}): SObjectSchema => ({ name: 'X__c', label: 'X', fields: [], ...more });
const folded = (...folders: FolderContents[]) => layerFolders(folders).objects.get('x__c')!;

describe('every attribute of an object', () => {
  it.each(Object.keys(TABLE) as (keyof SObjectSchema)[])('%s', (attribute) => {
    const [below, above, folder, standard, describeValue] = TABLE[attribute];
    const side = (value: unknown) => object(value === undefined ? {} : { [attribute]: value });
    expect(folded(read([side(below)]), read([side(above)]))[attribute]).toEqual(folder);
    expect(layerOnStandard(side(below), side(above))[attribute]).toEqual(standard);
    expect(rulesOnDescribe(side(below), side(above))[attribute]).toEqual(describeValue);
  });

  it('has a rule, or does not typecheck', () => {
    // @ts-expect-error: the table lacks a rule for an attribute the schema gains.
    const lacking: LayerRules<SObjectSchema & { brandNew?: true }> = LAYER_RULES;
    expect(lacking).toBe(LAYER_RULES);
  });
});

function folder(files: Record<string, string>): FolderContents {
  return schemaOf(files);
}

const meta = (body: string) => `<CustomObject ${xmlns}>${body}</CustomObject>`;
const text = (name: string) => `<CustomField ${xmlns}><fullName>${name}</fullName><type>Text</type><length>20</length></CustomField>`;
const validation = (active: boolean) => `<ValidationRule ${xmlns}><fullName>Guard</fullName><active>${active}</active><errorConditionFormula>true</errorConditionFormula><errorMessage>No.</errorMessage></ValidationRule>`;
const duplicateFile = (active: boolean) => `<DuplicateRule ${xmlns}><isActive>${active}</isActive></DuplicateRule>`;
const matchingFile = (status: string) => `<MatchingRules ${xmlns}><matchingRules><fullName>Same</fullName><ruleStatus>${status}</ruleStatus></matchingRules></MatchingRules>`;
const workflow = (body: string) => `<Workflow ${xmlns}>${body}</Workflow>`;
const workflowOf = (active: boolean) => workflow(`<rules><fullName>Stamp</fullName><active>${active}</active><triggerType>onAllChanges</triggerType></rules>`);
const flowFile = (status: string, type = 'AutoLaunchedFlow', object = 'X__c') =>
  `<Flow ${xmlns}><processType>${type}</processType><start><object>${object}</object><recordTriggerType>Create</recordTriggerType><triggerType>RecordBeforeSave</triggerType></start><status>${status}</status></Flow>`;

describe('a component of a later folder', () => {
  it('replaces the one of its name when it is inactive', () => {
    const files = (active: boolean) => ({
      'objects/X__c/validationRules/Guard.validationRule-meta.xml': validation(active),
      'duplicateRules/X__c.Twice.duplicateRule-meta.xml': duplicateFile(active),
      'matchingRules/X__c.matchingRule-meta.xml': matchingFile(active ? 'Active' : 'Inactive'),
      'workflows/X__c.workflow-meta.xml': workflowOf(active),
      'flows/Fill.flow-meta.xml': flowFile(active ? 'Active' : 'Draft'),
    });
    const on = folded(folder(files(true)));
    expect([on.validationRules, on.duplicateRules, on.matchingRules, on.workflowRules, on.recordFlows].map((list) => list?.length)).toEqual([1, 1, 1, 1, 1]);
    const off = folded(folder(files(true)), folder(files(false)));
    expect([off.validationRules, off.duplicateRules, off.matchingRules, off.workflowRules, off.recordFlows]).toEqual([undefined, undefined, undefined, undefined, undefined]);
    expect(folded(folder(files(true)), folder(files(false)), folder(files(true))).validationRules).toHaveLength(1);
  });

  it('takes a flow off the object an earlier version of it started on', () => {
    const fill = (xml: string) => folder({ 'flows/Fill.flow-meta.xml': xml });
    const moved = layerFolders([fill(flowFile('Active')), fill(flowFile('Active', 'AutoLaunchedFlow', 'Y__c'))]).objects;
    expect(moved.get('x__c')!.recordFlows).toBeUndefined();
    expect(moved.get('y__c')!.recordFlows?.map((f) => f.name)).toEqual(['Fill']);
  });
});

describe('what a later folder restates', () => {
  const lookup = (parent: string, relationship?: string) =>
    `<CustomField ${xmlns}><fullName>Up__c</fullName><type>Lookup</type><referenceTo>${parent}</referenceTo>${relationship ? `<relationshipName>${relationship}</relationshipName>` : ''}</CustomField>`;
  const up = (parent: string, relationship?: string) => folder({ 'objects/X__c/fields/Up__c.field-meta.xml': lookup(parent, relationship) });
  const childrenOf = (object: string, ...folders: FolderContents[]) => layerFolders(folders).objects.get(object)?.childRelationships?.map((r) => r.relationshipName);

  it('takes the child relationship of the earlier version of a lookup off its parent', () => {
    expect(childrenOf('p__c', up('P__c', 'Kids'), up('P__c', 'Others'))).toEqual(['Others__r']);
    expect(childrenOf('p__c', up('P__c', 'Kids'), up('Q__c', 'Kids'))).toBeUndefined();
    expect(childrenOf('p__c', up('P__c', 'Kids'), up('P__c'))).toBeUndefined();
    expect(childrenOf('p__c', up('P__c', 'Kids'), folder({ 'objects/X__c/fields/B__c.field-meta.xml': text('B__c') }))).toEqual(['Kids__r']);
  });

  const flags = '<enableActivities>true</enableActivities><enableHistory>true</enableHistory><enableFeeds>true</enableFeeds><publishBehavior>PublishImmediately</publishBehavior><customSettingsType>Hierarchy</customSettingsType><sharingModel>Private</sharingModel>';
  const filed = (body: string) => folder({ 'objects/X__c/X__c.object-meta.xml': meta(`<label>Box</label>${body}`) });
  const set = (o: SObjectSchema) => [o.activities, o.history, o.feedEnabled, o.publishImmediately, o.customSetting, o.searchable];
  const none = [undefined, undefined, undefined, undefined, undefined, undefined];

  it("sets the flags of the object's file, false included", () => {
    const off = folded(filed(flags), filed('<enableActivities>false</enableActivities><sharingModel>ReadWrite</sharingModel>'));
    expect(set(off)).toEqual(none);
    expect(off.sharingModel).toBe('ReadWrite');
    expect(off.fields.map((f) => f.name)).not.toContain('LastActivityDate');
    expect(set(folded(filed(''), filed(flags)))).toEqual([true, true, true, true, true, true]);
  });

  it('leaves them alone for a retrieved .object file that holds only components of the object', () => {
    const partial = folder({ 'objects/X__c.object': meta(`<fields><fullName>B__c</fullName><type>Text</type><length>10</length></fields>`) });
    expect(set(folded(filed(flags), partial))).toEqual([true, true, true, true, true, true]);
    expect(set(folded(filed(flags), folder({ 'objects/X__c.object': meta('<label>Box</label>') })))).toEqual(none);
  });

  it("leaves them alone without the object's file", () => {
    const added = folder({ 'objects/X__c/fields/B__c.field-meta.xml': text('B__c') });
    expect(set(folded(filed(flags), added))).toEqual([true, true, true, true, true, true]);
    expect(folded(filed(flags), added).fields.map((f) => f.name)).toContain('LastActivityDate');
    expect(set(folded(added, filed(flags)))).toEqual([true, true, true, true, true, true]);
  });
});

describe('a standard field that source retrieves', () => {
  it('keeps the compound field the standard schema names', () => {
    const field = { name: 'FirstName', label: 'First Name', type: 'string' };
    const layered = layerOnStandard({ name: 'Contact', label: 'Contact', fields: [{ ...field, compoundFieldName: 'Name' }] }, { name: 'Contact', label: 'Contact', fields: [field] });
    expect(layered.fields).toEqual([{ ...field, compoundFieldName: 'Name' }]);
  });

  it('keeps whether the standard schema says a lookup is name-pointing', () => {
    const field = { name: 'OwnerId', label: 'Owner ID', type: 'reference' };
    const layered = (own: object) => layerOnStandard({ name: 'Case', label: 'Case', fields: [{ ...field, ...own }] }, { name: 'Case', label: 'Case', fields: [{ ...field, namePointingUnrecorded: true }] }).fields;
    expect(layered({ namePointing: true })).toEqual([{ ...field, namePointing: true }]);
    expect(layered({})).toEqual([field]);
  });
});

describe('two source folders', () => {
  const object = meta('<label>Box</label><sharingModel>ControlledByParent</sharingModel><nameField><type>AutoNumber</type><label>Number</label></nameField>');

  it('give what one folder with all their files gives', () => {
    const first = {
      'objects/X__c/X__c.object-meta.xml': object,
      'objects/X__c/fields/A__c.field-meta.xml': text('A__c'),
      'workflows/X__c.workflow-meta.xml': workflow('<rules><fullName>Stamp</fullName><active>true</active><triggerType>onAllChanges</triggerType></rules>'),
    };
    const second = {
      'objects/X__c/fields/B__c.field-meta.xml': text('B__c'),
      'workflows/X__c.workflow-meta.xml': workflow('<fieldUpdates><fullName>Set_B</fullName><field>B__c</field><operation>Null</operation></fieldUpdates>'),
    };
    const one = folded(folder({ ...first, ...second, 'workflows/X__c.workflow-meta.xml': workflow('<rules><fullName>Stamp</fullName><active>true</active><triggerType>onAllChanges</triggerType></rules><fieldUpdates><fullName>Set_B</fullName><field>B__c</field><operation>Null</operation></fieldUpdates>') }));
    expect(folded(folder(first), folder(second))).toEqual(one);
    expect(folded(folder(second), folder(first))).toEqual(one);
    expect(one.fields.find((f) => f.name === 'Name')).toMatchObject({ label: 'Number', autoNumber: true });
    expect(one.fields.map((f) => f.name)).not.toContain('OwnerId');
  });

  it('keep one record of each name of a custom metadata type, the later folder\'s, and one cache partition of each name', () => {
    const record = (label: string) => `<CustomMetadata ${xmlns}><label>${label}</label></CustomMetadata>`;
    const partition = (orgCapacity: number) => ({ namespace: 'local', name: 'P', isDefault: false, orgCapacity, sessionCapacity: 0 });
    const layered = layerFolders([
      { ...folder({ 'customMetadata/T.A.md-meta.xml': record('first'), 'customMetadata/T.B.md-meta.xml': record('kept') }), cachePartitions: [partition(1)] },
      { ...folder({ 'customMetadata/T.a.md-meta.xml': record('second') }), cachePartitions: [partition(2)] },
    ]);
    expect(layered.customMetadata.get('t__mdt')!.map((r) => r.Label)).toEqual(['second', 'kept']);
    expect(layered.cachePartitions).toEqual([partition(2)]);
  });

  it("keep a library's record and the project's record of one type and name apart", () => {
    const record = (label: string) => `<CustomMetadata ${xmlns}><label>${label}</label></CustomMetadata>`;
    const layered = layerFolders([schemaOf({ 'customMetadata/T.A.md-meta.xml': record('library') }, 'lib'), schemaOf({ 'customMetadata/lib__T.A.md-meta.xml': record('project') })]);
    expect(layered.customMetadata.get('lib__t__mdt')!.map((r) => [r.Label, r.NamespacePrefix ?? null, r.QualifiedApiName])).toEqual([
      ['library', 'lib', 'lib__A'],
      ['project', null, 'A'],
    ]);
  });

  it("read a record file named with the library's namespace as the org's version of the library's record", () => {
    const record = (label: string) => `<CustomMetadata ${xmlns}><label>${label}</label></CustomMetadata>`;
    const layered = layerFolders([schemaOf({ 'customMetadata/T.A.md-meta.xml': record('library') }, 'lib'), schemaOf({ 'customMetadata/lib__T.lib__A.md-meta.xml': record('org') })]);
    expect(layered.customMetadata.get('lib__t__mdt')!.map((r) => [r.Label, r.DeveloperName, r.NamespacePrefix ?? null, r.QualifiedApiName])).toEqual([['org', 'A', 'lib', 'lib__A']]);
  });

  it("lay the project's record over a library's record of the same name, field by field, whatever the order of the folders", () => {
    const value = (field: string, text: string) => `<values><field>${field}</field><value>${text}</value></values>`;
    const record = (label: string, values: string) => `<CustomMetadata ${xmlns}><label>${label}</label>${values}</CustomMetadata>`;
    const library = schemaOf({ 'customMetadata/T.A.md-meta.xml': record('library', value('Kept__c', 'library') + value('Both__c', 'library')) }, 'lib');
    const project = schemaOf({ 'customMetadata/lib__T.lib__A.md-meta.xml': record('project', value('lib__both__c', 'project') + value('lib__Own__c', 'project')) });
    for (const folders of [[library, project], [project, library]]) {
      expect(layerFolders(folders).customMetadata.get('lib__t__mdt')).toEqual([{ DeveloperName: 'A', NamespacePrefix: 'lib', QualifiedApiName: 'lib__A', MasterLabel: 'project', Label: 'project', lib__Kept__c: 'library', lib__both__c: 'project', lib__Own__c: 'project' }]);
    }
  });

  it("stop with a Gap on a file without a label that overrides a library's record, and read a project's own without one", () => {
    const empty = `<CustomMetadata ${xmlns}></CustomMetadata>`;
    const library = schemaOf({ 'customMetadata/T.A.md-meta.xml': `<CustomMetadata ${xmlns}><label>library</label></CustomMetadata>` }, 'lib');
    expect(() => layerFolders([library, schemaOf({ 'customMetadata/lib__T.lib__A.md-meta.xml': empty })])).toThrow("not implemented: a custom metadata record without a label over a package's record (lib__A of lib__t__mdt)");
    expect(layerFolders([library, schemaOf({ 'customMetadata/lib__T.B.md-meta.xml': empty })]).customMetadata.get('lib__t__mdt')!.map((r) => r.Label)).toEqual(['library', 'B']);
  });

  it("keep a library's rules and the project's rules of one bare name on one object apart", () => {
    const rule = (name: string, active: boolean) => `<ValidationRule ${xmlns}><fullName>${name}</fullName><active>${active}</active><errorConditionFormula>true</errorConditionFormula><errorMessage>no</errorMessage></ValidationRule>`;
    const files = (active: boolean) => ({
      'objects/Account/validationRules/Check.validationRule-meta.xml': rule('Check', active),
      'sharingRules/Account.sharingRules-meta.xml': '<SharingRules><sharingCriteriaRules><fullName>Share</fullName><accessLevel>Read</accessLevel><sharedTo><role>Top</role></sharedTo></sharingCriteriaRules></SharingRules>',
      'workflows/Account.workflow-meta.xml': `<Workflow ${xmlns}><fieldUpdates><fullName>Set</fullName><field>Name</field><operation>Null</operation></fieldUpdates><tasks><fullName>Call</fullName></tasks><rules><fullName>Run</fullName><active>true</active><triggerType>onAllChanges</triggerType><actions><name>Set</name><type>FieldUpdate</type></actions></rules></Workflow>`,
    });
    const account = layerFolders([schemaOf(files(true), 'lib'), schemaOf(files(true))]).objects.get('account')!;
    const names = (list: readonly { name: string }[] | undefined) => list?.map((r) => r.name).sort();
    expect(names(account.validationRules)).toEqual(['Check', 'lib__Check']);
    expect(names(account.sharingRules)).toEqual(['Share', 'lib__Share']);
    expect(names(account.workflowFieldUpdates)).toEqual(['Set', 'lib__Set']);
    expect(names(account.workflowTasks)).toEqual(['Call', 'lib__Call']);
    expect(account.workflowRules!.map((r) => r.actions![0]!.name).sort()).toEqual(['Set', 'lib__Set']);
    const off = layerFolders([schemaOf(files(true), 'lib'), schemaOf(files(true)), schemaOf(files(false))]).objects.get('account')!;
    expect(names(off.validationRules)).toEqual(['lib__Check']);
  });
});
