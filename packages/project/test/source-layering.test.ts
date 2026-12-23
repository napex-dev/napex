// Source folders layer as deploying them in order would (docs/explanation/design/project.md): what a run reads of a component in two folders comes from the later file, and a library's is another component.

import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { memoryTree } from '@napex/mirror';
import { openProject, setupRecords } from '@napex/project';
import { openSession } from '../../cli/src/testrun.ts';

type Files = Record<string, string>;

const xmlns = 'xmlns="http://soap.sforce.com/2006/04/metadata"';
const meta = (type: string, body: string) => `<${type} ${xmlns}>${body}</${type}>`;

/** The setup records of these folders, deployed in order; a folder with a namespace is a library. */
function setup(folders: (Files | { files: Files; namespace: string })[], flags = {}) {
  const sets = setupRecords(
    folders.map((f, i) => ('files' in f && typeof f.files === 'object' ? { tree: memoryTree(f.files as Files, `/folder${i}`), namespace: f.namespace as string } : { tree: memoryTree(f as Files, `/folder${i}`) })),
    flags,
  );
  return (sobject: string) => sets.find((s) => s.sobject === sobject)?.rows ?? [];
}

const permissionSet = (label: string, object: string) =>
  meta('PermissionSet', `<label>${label}</label><objectPermissions><allowRead>true</allowRead><object>${object}</object></objectPermissions>`);

describe('setup from two source folders', () => {
  it('reads a permission set, its grants included, from the later file', () => {
    const rows = setup([{ 'permissionsets/Access.permissionset-meta.xml': permissionSet('Old', 'Account') }, { 'permissionsets/Access.permissionset-meta.xml': permissionSet('New', 'Contact') }]);
    const set = rows('PermissionSet').filter((r) => r.Name === 'Access');
    expect(set.map((r) => r.Label)).toEqual(['New']);
    expect(rows('ObjectPermissions').filter((r) => r.ParentId === set[0]!.Id).map((r) => r.SobjectType)).toEqual(['Contact']);
  });

  it('reads a profile, a role, a group and an email template from the later file', () => {
    const folder = (license: string, parent: string, bosses: boolean, subject: string): Files => ({
      'profiles/Sales.profile-meta.xml': meta('Profile', `<userLicense>${license}</userLicense>`),
      'roles/Low.role-meta.xml': meta('Role', `<name>Low</name><parentRole>${parent}</parentRole>`),
      'roles/A.role-meta.xml': meta('Role', '<name>A</name>'),
      'roles/B.role-meta.xml': meta('Role', '<name>B</name>'),
      'groups/Team.group-meta.xml': meta('Group', `<name>Team</name><doesIncludeBosses>${bosses}</doesIncludeBosses>`),
      'email/Folder/Tmpl.email-meta.xml': meta('EmailTemplate', `<name>Tmpl</name><subject>${subject}</subject>`),
    });
    const rows = setup([folder('Salesforce', 'A', true, 'Old'), folder('Chatter Free', 'B', false, 'New')]);
    expect(rows('Profile').find((r) => r.Name === 'Sales')!.UserType).toBe('CsnOnly');
    const role = (name: string) => rows('UserRole').find((r) => r.DeveloperName === name)!;
    expect(role('Low').ParentRoleId).toBe(role('B').Id);
    expect(rows('Group').find((r) => r.DeveloperName === 'Team' && r.Type === 'Regular')!.DoesIncludeBosses).toBe(false);
    expect(rows('EmailTemplate').map((r) => r.Subject)).toEqual(['New']);
  });

  it("keeps a library's permission set beside the project's of the same name, each with its own grants", () => {
    const rows = setup(
      [{ namespace: 'lib', files: { 'permissionsets/Access.permissionset-meta.xml': permissionSet('Library', 'Account') } }, { 'permissionsets/Access.permissionset-meta.xml': permissionSet('Project', 'Contact') }],
      { assignPerms: ['Access'] },
    );
    const sets = rows('PermissionSet').filter((r) => r.Name === 'Access');
    expect(sets.map((r) => [r.Label, r.NamespacePrefix ?? null])).toEqual([['Library', 'lib'], ['Project', null]]);
    const granted = sets.map((s) => rows('ObjectPermissions').filter((p) => p.ParentId === s.Id).map((p) => p.SobjectType));
    expect(granted).toEqual([['Account'], ['Contact']]);
    expect(rows('PermissionSetAssignment').map((a) => a.PermissionSetId)).toContain(sets[1]!.Id);
    expect(setup([{ namespace: 'lib', files: { 'permissionsets/Only.permissionset-meta.xml': permissionSet('Only', 'Account') } }], { assignPerms: ['lib__Only'] })('PermissionSetAssignment').length).toBeGreaterThan(0);
  });

  it("does not let a library replace the project's profile, which no namespace tells apart", () => {
    const license = (name: string) => meta('Profile', `<userLicense>${name}</userLicense>`);
    const rows = setup([{ 'profiles/Sales.profile-meta.xml': license('Chatter Free') }, { namespace: 'lib', files: { 'profiles/Sales.profile-meta.xml': license('Salesforce') } }]);
    expect(rows('Profile').find((r) => r.Name === 'Sales')!.UserType).toBe('CsnOnly');
  });
});

describe('a profile in two source folders, which a deploy merges', () => {
  const object = (name: string, edit = false) => `<objectPermissions><allowEdit>${edit}</allowEdit><allowRead>true</allowRead><object>${name}</object></objectPermissions>`;
  const field = (name: string, editable: boolean) => `<fieldPermissions><editable>${editable}</editable><field>${name}</field><readable>true</readable></fieldPermissions>`;
  const user = (name: string, enabled: boolean) => `<userPermissions><enabled>${enabled}</enabled><name>${name}</name></userPermissions>`;
  const folder = (body: string): Files => ({ 'profiles/Sales.profile-meta.xml': meta('Profile', body) });
  const two = [
    folder(`<userLicense>Chatter Free</userLicense>${object('Account')}${object('Lead')}${field('Account.A__c', true)}${user('EditTask', true)}${user('EditEvent', true)}`),
    folder(`${object('Lead', true)}${object('Contact')}${field('Account.B__c', false)}${user('EditTask', false)}`),
  ];

  it('holds the grants of both, the later folder winning per entry', () => {
    const rows = setup(two);
    const set = rows('PermissionSet').find((s) => s.Label === 'Sales')!;
    const own = (sobject: string) => rows(sobject).filter((p) => p.ParentId === set.Id);
    expect(own('ObjectPermissions').map((p) => [p.SobjectType, p.PermissionsEdit])).toEqual([['Account', false], ['Lead', true], ['Contact', false]]);
    expect(own('FieldPermissions').map((p) => p.Field)).toEqual(['Account.A__c', 'Account.B__c']);
    expect([set.PermissionsEditTask ?? false, set.PermissionsEditEvent]).toEqual([false, true]);
    // The later file names no licence, so the profile keeps the one it has.
    expect(rows('Profile').find((p) => p.Name === 'Sales')!.UserType).toBe('CsnOnly');
  });

  it("keeps the project's entry over a library's, and adds what only the library grants", () => {
    const rows = setup([folder(object('Lead', true)), { namespace: 'lib', files: folder(`${object('Lead')}${object('Case')}`) }]);
    const sales = rows('PermissionSet').find((s) => s.Label === 'Sales')!;
    expect(rows('ObjectPermissions').filter((p) => p.ParentId === sales.Id).map((p) => [p.SobjectType, p.PermissionsEdit])).toEqual([['Case', false], ['Lead', true]]);
  });
});

/** An sfdx project on disk with the package directories `one` and `two`. */
function project(files: Files): string {
  const dir = mkdtempSync(join(tmpdir(), 'napex-layering-'));
  const all = { 'sfdx-project.json': JSON.stringify({ packageDirectories: [{ path: 'one', default: true }, { path: 'two' }], sourceApiVersion: '68.0' }), 'one/.keep': '', 'two/.keep': '', ...files };
  for (const [path, body] of Object.entries(all)) {
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(join(dir, path), body);
  }
  return dir;
}

const beforeSave = (target: string, status = 'Active') =>
  meta(
    'Flow',
    `<apiVersion>62.0</apiVersion><processType>AutoLaunchedFlow</processType><status>${status}</status>
  <start><object>Rule__c</object><recordTriggerType>Create</recordTriggerType><triggerType>RecordBeforeSave</triggerType><connector><targetReference>Set</targetReference></connector></start>
  <assignments><name>Set</name><label>Set</label><assignmentItems><assignToReference>$Record.${target}</assignToReference><operator>Assign</operator><value><stringValue>ran</stringValue></value></assignmentItems></assignments>`,
  );
const textField = (name: string) => meta('CustomField', `<fullName>${name}</fullName><label>${name}</label><type>Text</type><length>20</length>`);

/** Saves a record in a project of two source folders: the failure of the assertion on what its flows left in A__c and B__c, or none. */
function saved(files: Files, expected: string): string | null {
  const dir = project({
    'one/objects/Rule__c/Rule__c.object-meta.xml': meta('CustomObject', '<label>Rule</label>'),
    'one/objects/Rule__c/fields/A__c.field-meta.xml': textField('A__c'),
    'one/objects/Rule__c/fields/B__c.field-meta.xml': textField('B__c'),
    'one/classes/RuleTest.cls': `@IsTest private class RuleTest {
  @IsTest static void saves() { insert new Rule__c(); Rule__c r = [SELECT A__c, B__c FROM Rule__c]; System.assertEquals('${expected}', r.A__c + '/' + r.B__c); }
}`,
    ...files,
  });
  return openSession({ folder: dir }).run('RuleTest').methods[0]!.message;
}

describe('flows of two source folders', () => {
  it('both run when each folder has its own before-save flow on the object', () => {
    expect(saved({ 'one/flows/Set_A.flow-meta.xml': beforeSave('A__c'), 'two/flows/Set_B.flow-meta.xml': beforeSave('B__c') }, 'ran/ran')).toBeNull();
  });

  it('leave out the one a later folder deactivates', () => {
    const files = {
      'one/flows/Set_A.flow-meta.xml': beforeSave('A__c'),
      'one/flows/Set_B.flow-meta.xml': beforeSave('B__c'),
      'two/flows/Set_B.flow-meta.xml': beforeSave('B__c', 'Obsolete'),
    };
    expect(saved(files, 'ran/null')).toBeNull();
  });
});

describe('a project of two package directories', () => {
  it('loads a trigger of one name once, from the later directory', () => {
    const open = openProject(project({ 'one/triggers/T.trigger': 'trigger T on Account (before insert) {}', 'two/triggers/T.trigger': 'trigger T on Contact (before insert) {}' }));
    expect(open.triggers.map((t) => t.decl?.sobject)).toEqual(['Contact']);
  });

  it('has a flow that a later directory holds inactive as inactive', () => {
    const flow = (status: string) => meta('Flow', `<status>${status}</status>`);
    const open = openProject(project({ 'one/flows/F.flow-meta.xml': flow('Active'), 'two/flows/F.flow-meta.xml': flow('Obsolete') }));
    expect([...open.flows.values()].map((f) => f.status)).toEqual(['Obsolete']);
  });

  it('gives a field the values of a global value set of another directory, the later set winning', () => {
    const set = (value: string) => meta('GlobalValueSet', `<customValue><fullName>${value}</fullName><label>${value}</label></customValue>`);
    const open = openProject(
      project({
        'one/objects/Widget__c/fields/Colour__c.field-meta.xml': meta('CustomField', '<fullName>Colour__c</fullName><label>Colour</label><type>Picklist</type><valueSet><valueSetName>Colours</valueSetName></valueSet>'),
        'one/globalValueSets/Colours.globalValueSet-meta.xml': set('Old'),
        'two/globalValueSets/Colours.globalValueSet-meta.xml': set('New'),
      }),
    );
    const colour = open.schema.sobject!('Widget__c')!.fields.find((f) => f.name === 'Colour__c')!;
    expect(colour.picklist?.map((v) => v.value)).toEqual(['New']);
  });

  it('knows an alert\'s email template that lies in another directory', () => {
    const open = openProject(
      project({
        'one/workflows/Widget__c.workflow-meta.xml': meta('Workflow', '<alerts><fullName>Tell</fullName><template>Folder/Tmpl</template></alerts>'),
        'two/email/Folder/Tmpl.email-meta.xml': meta('EmailTemplate', '<name>Tmpl</name>'),
      }),
    );
    expect(open.schema.sobject!('Widget__c')!.emailAlerts).toEqual([{ name: 'Tell', template: 'Folder/Tmpl', templateInSource: true }]);
  });
});
