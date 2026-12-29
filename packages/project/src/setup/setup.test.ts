import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { openProject } from '@napex/project';

const RUNNING = '005SB1000000001AAA';

function sfdx(files: Record<string, string> = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'napex-setup-'));
  put(dir, 'sfdx-project.json', JSON.stringify({ packageDirectories: [{ path: 'force-app', default: true }], sourceApiVersion: '68.0' }));
  mkdirSync(join(dir, 'force-app'));
  for (const [path, body] of Object.entries(files)) put(dir, path, body);
  return dir;
}

function put(dir: string, path: string, body: string) {
  mkdirSync(dirname(join(dir, path)), { recursive: true });
  writeFileSync(join(dir, path), body);
}

const rowsOf = (dir: string, sobject: string, flags = {}) => openProject(dir, flags).setupRecords(RUNNING).find((s) => s.sobject === sobject)?.rows ?? [];
const names = (rows: Record<string, unknown>[]) => rows.map((r) => r.Name);
const META = 'force-app/main/default';

describe('built-in setup records', () => {
  it('hold the default org profiles and the running user with no source', () => {
    const dir = sfdx();
    expect(names(rowsOf(dir, 'Profile'))).toEqual(expect.arrayContaining(['System Administrator', 'Standard User']));
    const user = rowsOf(dir, 'User');
    expect(user.map((u) => u.Name)).toEqual(['Test User', 'Automated Process', 'Integration User']);
    expect(user[0]).toMatchObject({ Id: RUNNING, ProfileId: rowsOf(dir, 'Profile').find((p) => p.Name === 'System Administrator')!.Id });
    expect(rowsOf(dir, 'Group').map((g) => g.DeveloperName)).toContain('AllInternalUsers');
  });

  it('hold the standard user licenses, and a profile from source takes the one its <userLicense> names', () => {
    const dir = sfdx({
      [`${META}/profiles/Integration.profile-meta.xml`]: '<Profile xmlns="http://soap.sforce.com/2006/04/metadata"><userLicense>Salesforce Integration</userLicense></Profile>',
      [`${META}/profiles/Plain.profile-meta.xml`]: '<Profile xmlns="http://soap.sforce.com/2006/04/metadata"><userLicense>No Such License</userLicense></Profile>',
    });
    const license = rowsOf(dir, 'UserLicense').find((l) => l.Name === 'Salesforce Integration');
    expect(license).toBeDefined();
    expect(rowsOf(dir, 'Profile').find((p) => p.Name === 'Integration')).toMatchObject({ UserLicenseId: license!.Id });
    const unknown = rowsOf(dir, 'Profile').find((p) => p.Name === 'Plain')?.UserLicenseId;
    expect(rowsOf(dir, 'UserLicense').map((l) => l.Id)).not.toContain(unknown);
  });

  it('count the seats of every user license, with seats free for a community user', () => {
    const licenses = rowsOf(sfdx(), 'UserLicense');
    for (const license of licenses) expect([license.Name, typeof license.TotalLicenses, typeof license.UsedLicenses]).toEqual([license.Name, 'number', 'number']);
    for (const name of ['Customer Community', 'Customer Community Login']) {
      const license = licenses.find((l) => l.Name === name)!;
      expect(license.TotalLicenses as number).toBeGreaterThan(license.UsedLicenses as number);
    }
  });

  it('hold every standard profile a new org has, such as Minimum Access - Salesforce', () => {
    const profiles = rowsOf(sfdx(), 'Profile');
    expect(names(profiles)).toEqual(expect.arrayContaining(['Minimum Access - Salesforce', 'Minimum Access - API Only Integrations', 'Marketing User', 'Customer Community User']));
    expect(new Set(profiles.map((p) => p.Id)).size).toBe(profiles.length);
  });

  it('name the running user by --user-name', () => {
    expect(rowsOf(sfdx(), 'User', { userName: 'ada@example.com' })[0]).toMatchObject({ Username: 'ada@example.com' });
  });
});

describe('task statuses and priorities, and the classes of the project', () => {
  it('a new org has the five task statuses, one default and one closed, and three priorities', () => {
    const dir = sfdx();
    expect(rowsOf(dir, 'TaskStatus').map((r) => [r.ApiName, r.IsClosed, r.IsDefault])).toEqual([['Not Started', false, true], ['In Progress', false, false], ['Completed', true, false], ['Waiting on someone else', false, false], ['Deferred', false, false]]);
    expect(rowsOf(dir, 'TaskPriority').map((r) => r.ApiName)).toEqual(['High', 'Normal', 'Low']);
  });

  it('every class of source is an ApexClass row, a library under its namespace', () => {
    const dir = sfdx({ [`${META}/classes/Own.cls`]: 'public class Own {}', 'lib/classes/Lib.cls': 'public class Lib {}' });
    const rows = openProject(dir, { sources: [{ path: join(dir, 'lib'), namespace: 'lib' }] }).setupRecords(RUNNING).find((s) => s.sobject === 'ApexClass')?.rows ?? [];
    expect(rows).toEqual(expect.arrayContaining([
      expect.objectContaining({ Name: 'Own', NamespacePrefix: null, Status: 'Active', IsValid: true }),
      expect.objectContaining({ Name: 'Lib', NamespacePrefix: 'lib' }),
    ]));
    expect(String(rows[0]!.Id)).toMatch(/^01p/);
  });
});

describe('record types of source', () => {
  it('are RecordType rows with the Ids the describe gives, the Master record type left out', () => {
    const rt = (name: string) => `<RecordType xmlns="http://soap.sforce.com/2006/04/metadata"><fullName>${name}</fullName><active>true</active><label>${name} label</label></RecordType>`;
    const dir = sfdx({
      [`${META}/objects/Thing__c/Thing__c.object-meta.xml`]: '<CustomObject xmlns="http://soap.sforce.com/2006/04/metadata"><label>Thing</label></CustomObject>',
      [`${META}/objects/Thing__c/recordTypes/Big.recordType-meta.xml`]: rt('Big'),
      [`${META}/objects/Contact/recordTypes/Client.recordType-meta.xml`]: rt('Client'),
    });
    const project = openProject(dir);
    const rows = project.setupRecords(RUNNING).find((s) => s.sobject === 'RecordType')?.rows ?? [];
    expect(rows).toEqual(expect.arrayContaining([
      expect.objectContaining({ DeveloperName: 'Big', Name: 'Big label', SobjectType: 'Thing__c', IsActive: true, Id: project.schema.sobject!('Thing__c')!.recordTypes!.find((r) => r.developerName === 'Big')!.id }),
      expect.objectContaining({ DeveloperName: 'Client', SobjectType: 'Contact', Id: project.schema.sobject!('Contact')!.recordTypes!.find((r) => r.developerName === 'Client')!.id }),
    ]));
    expect(rows.map((r) => r.DeveloperName)).not.toContain('Master');
  });
});

describe('email templates of source', () => {
  it('are EmailTemplate rows with the folder, subject, text body and the HTML of the .email file', () => {
    const dir = sfdx({
      [`${META}/email/Depos/Welcome_DA.email-meta.xml`]: '<?xml version="1.0"?><EmailTemplate xmlns="http://soap.sforce.com/2006/04/metadata"><available>true</available><description>Hello</description><encodingKey>UTF-8</encodingKey><name>Welcome (DA)</name><style>none</style><subject>Velkommen</subject><textOnly>Hej %%NAME%%</textOnly><type>custom</type></EmailTemplate>',
      [`${META}/email/Depos/Welcome_DA.email`]: '<html>Hej</html>',
      [`${META}/email/Depos.emailFolder-meta.xml`]: '<EmailFolder><name>Depos</name></EmailFolder>',
    });
    expect(rowsOf(dir, 'EmailTemplate')).toEqual([
      expect.objectContaining({ DeveloperName: 'Welcome_DA', Name: 'Welcome (DA)', Subject: 'Velkommen', Body: 'Hej %%NAME%%', HtmlValue: '<html>Hej</html>', FolderName: 'Depos', IsActive: true, TemplateType: 'custom', Encoding: 'UTF-8', Description: 'Hello' }),
    ]);
    expect(String(rowsOf(dir, 'EmailTemplate')[0]!.Id)).toMatch(/^00X/);
  });
});

describe('email folders of source', () => {
  it('are Folder rows of Type Email, and the FolderId of the templates in them', () => {
    const dir = sfdx({
      [`${META}/email/Depos.emailFolder-meta.xml`]: '<EmailFolder xmlns="http://soap.sforce.com/2006/04/metadata"><accessType>Hidden</accessType><name>Depos folder</name><publicFolderAccess>ReadWrite</publicFolderAccess></EmailFolder>',
      [`${META}/email/Depos/Welcome.email-meta.xml`]: '<EmailTemplate><name>Welcome</name></EmailTemplate>',
    });
    const folders = rowsOf(dir, 'Folder');
    expect(folders).toEqual([expect.objectContaining({ DeveloperName: 'Depos', Name: 'Depos folder', Type: 'Email', AccessType: 'Hidden' })]);
    expect(rowsOf(dir, 'EmailTemplate')[0]).toMatchObject({ FolderId: folders[0]!.Id });
  });

  it('are of Type EmailTemplate, Hidden and read only when the root element is EmailTemplateFolder', () => {
    const dir = sfdx({
      [`${META}/email/Sales.emailFolder-meta.xml`]: '<EmailTemplateFolder xmlns="http://soap.sforce.com/2006/04/metadata"><name>Sales folder</name></EmailTemplateFolder>',
      [`${META}/email/Sales/Welcome.email-meta.xml`]: '<EmailTemplate><name>Welcome</name></EmailTemplate>',
    });
    const folders = rowsOf(dir, 'Folder');
    expect(folders).toEqual([expect.objectContaining({ DeveloperName: 'Sales', Name: 'Sales folder', Type: 'EmailTemplate', AccessType: 'Hidden', IsReadonly: true })]);
    expect(rowsOf(dir, 'EmailTemplate')[0]).toMatchObject({ FolderId: folders[0]!.Id });
  });
});

describe('assignment rules of source', () => {
  it('are rows of AssignmentRule, active or not (case order/056)', () => {
    const dir = sfdx({ [`${META}/assignmentRules/Case.assignmentRules-meta.xml`]: '<AssignmentRules><assignmentRule><fullName>Route</fullName><active>true</active></assignmentRule><assignmentRule><fullName>Old</fullName><active>false</active></assignmentRule></AssignmentRules>' });
    expect(rowsOf(dir, 'AssignmentRule')).toMatchObject([{ Name: 'Route', SobjectType: 'Case', Active: true }, { Name: 'Old', SobjectType: 'Case', Active: false }]);
  });
});

describe('source setup records', () => {
  it('add a permission set, group, queue, role and profile by name', () => {
    const dir = sfdx({
      [`${META}/permissionsets/Sales.permissionset-meta.xml`]: '<PermissionSet><label>Sales Rep</label></PermissionSet>',
      [`${META}/groups/Ops.group-meta.xml`]: '<Group><name>Ops team</name></Group>',
      [`${META}/queues/Triage.queue-meta.xml`]: '<Queue><name>Triage Queue</name></Queue>',
      [`${META}/roles/Boss.role-meta.xml`]: '<Role><name>The Boss</name></Role>',
      [`${META}/profiles/Custom.profile-meta.xml`]: '<Profile/>',
    });
    expect(rowsOf(dir, 'PermissionSet').map((r) => r.Name)).toContain('Sales');
    expect(rowsOf(dir, 'Group').map((r) => r.DeveloperName)).toEqual(expect.arrayContaining(['Ops', 'Triage']));
    expect(rowsOf(dir, 'Group').find((r) => r.DeveloperName === 'Triage')).toMatchObject({ Type: 'Queue' });
    expect(rowsOf(dir, 'UserRole').map((r) => r.DeveloperName)).toContain('Boss');
    expect(names(rowsOf(dir, 'Profile'))).toContain('Custom');
  });

  it('are given to the user by --role, --assign-perms and --assign-psg', () => {
    const dir = sfdx({
      [`${META}/permissionsets/Sales.permissionset-meta.xml`]: '<PermissionSet/>',
      [`${META}/permissionsetgroups/Bundle.permissionsetgroup-meta.xml`]: '<PermissionSetGroup/>',
      [`${META}/roles/Boss.role-meta.xml`]: '<Role/>',
    });
    const flags = { role: 'Boss', assignPerms: ['Sales'], assignPsg: ['Bundle'] };
    const ofProfile = new Set(rowsOf(dir, 'PermissionSet').filter((p) => p.IsOwnedByProfile).map((p) => p.Id));
    const assigned = rowsOf(dir, 'PermissionSetAssignment', flags).filter((a) => !ofProfile.has(a.PermissionSetId as string));
    expect(assigned).toHaveLength(2);
    expect(assigned.every((a) => a.AssigneeId === RUNNING)).toBe(true);
    const sales = rowsOf(dir, 'PermissionSet').find((p) => p.Name === 'Sales')!;
    expect(assigned.map((a) => a.PermissionSetId)).toContain(sales.Id);
    expect(rowsOf(dir, 'User', flags)[0]!.UserRoleId).toBe(rowsOf(dir, 'UserRole')[0]!.Id);
  });

  it('give a permission set group the permission set of its own, as an org does, so assigning the group has a set to store', () => {
    const dir = sfdx({ [`${META}/permissionsetgroups/Bundle.permissionsetgroup-meta.xml`]: '<PermissionSetGroup><label>The bundle</label></PermissionSetGroup>' });
    const group = rowsOf(dir, 'PermissionSetGroup')[0]!;
    expect(rowsOf(dir, 'PermissionSet').filter((p) => p.PermissionSetGroupId === group.Id)).toEqual([expect.objectContaining({ Type: 'Group', Name: 'Bundle', Label: 'The bundle', IsCustom: true })]);
  });

  it('stop on a name that is neither built in nor in source', () => {
    expect(() => openProject(sfdx(), { assignPerms: ['Nope'] })).toThrow(/--assign-perms Nope.*no permission set/);
    expect(() => openProject(sfdx(), { role: 'Nope' })).toThrow(/--role Nope/);
  });
});

describe('custom permissions and what permission sets and groups grant (docs/explanation/design/project.md)', () => {
  const GRANTING = {
    [`${META}/customPermissions/Can_Do.customPermission-meta.xml`]: '<CustomPermission><label>Can do</label><description>It lets you.</description></CustomPermission>',
    [`${META}/customPermissions/Other.customPermission-meta.xml`]: '<CustomPermission><label>Other</label></CustomPermission>',
    [`${META}/permissionsets/Doer.permissionset-meta.xml`]:
      '<PermissionSet><customPermissions><enabled>true</enabled><name>Can_Do</name></customPermissions><customPermissions><enabled>false</enabled><name>Other</name></customPermissions><classAccesses><apexClass>Helper</apexClass><enabled>true</enabled></classAccesses></PermissionSet>',
    [`${META}/permissionsetgroups/Bundle.permissionsetgroup-meta.xml`]: '<PermissionSetGroup><permissionSets>Doer</permissionSets></PermissionSetGroup>',
    [`${META}/classes/Helper.cls`]: 'public class Helper {}',
    [`${META}/classes/Helper.cls-meta.xml`]: '<ApexClass><apiVersion>68.0</apiVersion></ApexClass>',
  };

  it('make a CustomPermission row for each file', () => {
    const rows = rowsOf(sfdx(GRANTING), 'CustomPermission');
    expect(rows.map((r) => [r.DeveloperName, r.MasterLabel, r.NamespacePrefix, r.Description])).toEqual([
      ['Can_Do', 'Can do', null, 'It lets you.'],
      ['Other', 'Other', null, null],
    ]);
  });

  it('give each permission set a SetupEntityAccess for every enabled custom permission and Apex class', () => {
    const dir = sfdx(GRANTING);
    const doer = rowsOf(dir, 'PermissionSet').find((p) => p.Name === 'Doer')!;
    const access = rowsOf(dir, 'SetupEntityAccess').filter((a) => a.ParentId === doer.Id);
    const canDo = rowsOf(dir, 'CustomPermission').find((p) => p.DeveloperName === 'Can_Do')!;
    expect(access.map((a) => [a.SetupEntityType, a.SetupEntityId === canDo.Id])).toEqual([['CustomPermission', true], ['ApexClass', false]]);
    expect(access[1]!.SetupEntityId).toBe(rowsOf(dir, 'ApexClass').find((c) => c.Name === 'Helper')!.Id);
  });

  it('make a PermissionSetGroupComponent for each set of a group, and give the group its own set their access', () => {
    const dir = sfdx(GRANTING);
    const group = rowsOf(dir, 'PermissionSetGroup')[0]!;
    const doer = rowsOf(dir, 'PermissionSet').find((p) => p.Name === 'Doer')!;
    expect(rowsOf(dir, 'PermissionSetGroupComponent')).toEqual([expect.objectContaining({ PermissionSetGroupId: group.Id, PermissionSetId: doer.Id })]);
    const own = rowsOf(dir, 'PermissionSet').find((p) => p.PermissionSetGroupId === group.Id)!;
    expect(rowsOf(dir, 'SetupEntityAccess').filter((a) => a.ParentId === own.Id).map((a) => a.SetupEntityType)).toEqual(['CustomPermission', 'ApexClass']);
  });

  it('make a muting set of source a component of its group, with the permissions it mutes (case tests/Tst_PermissionSetKinds)', () => {
    const dir = sfdx({
      [`${META}/permissionsets/Doer.permissionset-meta.xml`]: '<PermissionSet/>',
      [`${META}/mutingpermissionsets/Quiet.mutingpermissionset-meta.xml`]:
        '<MutingPermissionSet><label>Quiet</label><fieldPermissions><editable>true</editable><field>Thing__c.Name__c</field><readable>false</readable></fieldPermissions></MutingPermissionSet>',
      [`${META}/permissionsetgroups/Muted.permissionsetgroup-meta.xml`]: '<PermissionSetGroup><permissionSets>Doer</permissionSets><mutingPermissionSets>Quiet</mutingPermissionSets></PermissionSetGroup>',
    });
    const muting = rowsOf(dir, 'MutingPermissionSet')[0]!;
    expect(muting).toMatchObject({ DeveloperName: 'Quiet' });
    expect(rowsOf(dir, 'PermissionSetGroupComponent').map((c) => c.PermissionSetId)).toContain(muting.Id);
    expect(rowsOf(dir, 'FieldPermissions')).toEqual([expect.objectContaining({ ParentId: muting.Id, Field: 'Thing__c.Name__c', PermissionsEdit: true, PermissionsRead: false })]);
  });

  it('give a muting set a row for a custom permission it lists, and the group none (case tests/Tst_MutedAccess)', () => {
    const listing = '<customPermissions><enabled>true</enabled><name>Perm</name></customPermissions>';
    const dir = sfdx({
      [`${META}/customPermissions/Perm.customPermission-meta.xml`]: '<CustomPermission><label>Perm</label></CustomPermission>',
      [`${META}/permissionsets/Doer.permissionset-meta.xml`]: `<PermissionSet>${listing}</PermissionSet>`,
      [`${META}/mutingpermissionsets/Quiet.mutingpermissionset-meta.xml`]: `<MutingPermissionSet><label>Quiet</label>${listing}</MutingPermissionSet>`,
      [`${META}/permissionsetgroups/Muted.permissionsetgroup-meta.xml`]: '<PermissionSetGroup><permissionSets>Doer</permissionSets><mutingPermissionSets>Quiet</mutingPermissionSets></PermissionSetGroup>',
    });
    const doer = rowsOf(dir, 'PermissionSet').find((p) => p.Name === 'Doer')!;
    expect(rowsOf(dir, 'SetupEntityAccess').map((a) => [a.ParentId, a.SetupEntityType])).toEqual([
      [rowsOf(dir, 'MutingPermissionSet')[0]!.Id, 'CustomPermission'],
      [doer.Id, 'CustomPermission'],
    ]);
  });

  it('name a custom permission of a namespaced source folder by its namespace', () => {
    const dir = sfdx();
    mkdirSync(join(dir, 'lib'));
    put(dir, 'lib/customPermissions/Packaged.customPermission-meta.xml', '<CustomPermission><label>Packaged</label></CustomPermission>');
    expect(rowsOf(dir, 'CustomPermission', { sources: [{ path: 'lib', namespace: 'pkg' }] }).map((r) => [r.DeveloperName, r.NamespacePrefix])).toEqual([['Packaged', 'pkg']]);
  });
});

describe('the users every org has (docs/explanation/design/project.md)', () => {
  const SITE = `<CustomSite><masterLabel>Sb Site</masterLabel><siteType>Visualforce</siteType><urlPathPrefix>sbsite</urlPathPrefix><active>true</active></CustomSite>`;
  const EXPERIENCE = '<DigitalExperienceConfig><label>Portal</label><site><urlPathPrefix>portal</urlPathPrefix></site><space>site/Portal1</space></DigitalExperienceConfig>';

  it('are Automated Process and an active integration user on the Salesforce Integration license', () => {
    const dir = sfdx();
    const users = rowsOf(dir, 'User');
    expect(users.find((u) => u.UserType === 'AutomatedProcess')).toMatchObject({ Name: 'Automated Process', Alias: 'autoproc', IsActive: true });
    const integration = users.find((u) => u.Name === 'Integration User')!;
    const profile = rowsOf(dir, 'Profile').find((p) => p.Id === integration.ProfileId)!;
    expect(profile.Name).toBe('Minimum Access - API Only Integrations');
    expect(rowsOf(dir, 'UserLicense').find((l) => l.Id === profile.UserLicenseId)!.Name).toBe('Salesforce Integration');
    expect(integration.IsActive).toBe(true);
  });

  it('name the organization in usernames, in lowercase', () => {
    const rows = openProject(sfdx(), {}).setupRecords(RUNNING, '00D5B2000000001UAA').find((s) => s.sobject === 'User')!.rows;
    expect(rows.find((u) => u.Name === 'Automated Process')).toMatchObject({ Username: 'autoproc@00d5b2000000001uaa' });
  });

  it('have a Guest user for each site, a Site and a DomainSite', () => {
    const dir = sfdx({ [`${META}/sites/Sb_Site.site-meta.xml`]: SITE, [`${META}/digitalExperienceConfigs/Portal1.digitalExperienceConfig-meta.xml`]: EXPERIENCE });
    const sites = rowsOf(dir, 'Site');
    expect(sites.map((s) => [s.Name, s.MasterLabel, s.UrlPathPrefix, s.SiteType, s.Status])).toEqual([
      ['Portal1', 'Portal', 'portal', 'ChatterNetworkPicasso', 'Active'],
      ['Sb_Site', 'Sb Site', 'sbsite', 'Visualforce', 'Active'],
    ]);
    const guests = rowsOf(dir, 'User').filter((u) => u.UserType === 'Guest');
    expect(guests.map((g) => [g.Name, g.Username, g.IsActive])).toEqual([
      ['Portal Site Guest User', 'portal1@00d000000000001aaa.org.force.com', true],
      ['Sb Site Site Guest User', 'sb_site@00d000000000001aaa.org.force.com', true],
    ]);
    expect(sites.map((s) => s.GuestUserId)).toEqual(guests.map((g) => g.Id));
    const domains = rowsOf(dir, 'Domain');
    expect(domains.map((d) => d.HttpsOption)).toEqual(['CommunityAlt', 'SitesAlt']);
    const domainSites = rowsOf(dir, 'DomainSite');
    expect(domainSites.map((d) => [d.PathPrefix, domains.find((x) => x.Id === d.DomainId)!.HttpsOption])).toEqual([['/portal', 'CommunityAlt'], ['/sbsite', 'SitesAlt']]);
    const profile = rowsOf(dir, 'Profile').find((p) => p.Id === guests[1]!.ProfileId)!;
    expect(profile).toMatchObject({ Name: 'Sb Site Profile', UserType: 'Guest' });
  });

  it('give a user of a profile its UserType from the licence of the profile', () => {
    const dir = sfdx({ [`${META}/profiles/Portal.profile-meta.xml`]: '<Profile><userLicense>Customer Community Plus</userLicense></Profile>' });
    expect(rowsOf(dir, 'Profile').find((p) => p.Name === 'Portal')).toMatchObject({ UserType: 'PowerCustomerSuccess' });
  });
});

describe('setup source is read as XML', () => {
  const xml = (root: string, body: string) => `<${root} xmlns="http://soap.sforce.com/2006/04/metadata">${body}</${root}>`;

  it('decodes entities and leaves out what is commented out', () => {
    const grant = (object: string) => `<objectPermissions><allowRead>true</allowRead><object>${object}</object></objectPermissions>`;
    const dir = sfdx({
      [`${META}/permissionsets/SM.permissionset-meta.xml`]: xml('PermissionSet', `<label>Sales &amp; Marketing</label>${grant('Account')}<!-- ${grant('Contact')} -->`),
      [`${META}/profiles/P.profile-meta.xml`]: xml('Profile', `${grant('Lead')}<!-- ${grant('Case')} -->`),
      [`${META}/roles/R.role-meta.xml`]: xml('Role', '<name>R&amp;D</name>'),
      [`${META}/customPermissions/C.customPermission-meta.xml`]: xml('CustomPermission', '<label>Terms &amp; Conditions</label><description>a &lt; b</description>'),
      [`${META}/staticresources/S.resource-meta.xml`]: xml('StaticResource', '<contentType>text/plain</contentType><description>R&amp;D</description>'),
      [`${META}/staticresources/S.txt`]: 'x',
    });
    expect(rowsOf(dir, 'PermissionSet').find((r) => r.Name === 'SM')).toMatchObject({ Label: 'Sales & Marketing' });
    const sets = rowsOf(dir, 'PermissionSet').filter((r) => r.Name === 'SM' || r.Label === 'P').map((r) => r.Id);
    expect(rowsOf(dir, 'ObjectPermissions').filter((r) => sets.includes(r.ParentId!)).map((r) => r.SobjectType).sort()).toEqual(['Account', 'Lead']);
    expect(rowsOf(dir, 'UserRole')).toMatchObject([{ Name: 'R&D' }]);
    expect(rowsOf(dir, 'CustomPermission')).toMatchObject([{ MasterLabel: 'Terms & Conditions', Description: 'a < b' }]);
    expect(rowsOf(dir, 'StaticResource')).toMatchObject([{ Description: 'R&D' }]);
  });
});

describe('a project with many permissions', () => {
  it('opens in time that grows with its field permissions, not with their square', { timeout: 5000 }, () => {
    const count = 100_000;
    const grants = Array.from({ length: count }, (_, i) => `<fieldPermissions><editable>false</editable><field>Account.F${i}__c</field><readable>true</readable></fieldPermissions>`).join('');
    const dir = sfdx({ [`${META}/profiles/Wide.profile-meta.xml`]: `<Profile xmlns="http://soap.sforce.com/2006/04/metadata">${grants}</Profile>` });
    const own = rowsOf(dir, 'FieldPermissions').filter((r) => String(r.Field).startsWith('Account.F'));
    expect([own.length, own[0]!.Field, own.at(-1)!.Field]).toEqual([count, 'Account.F0__c', `Account.F${count - 1}__c`]);
  });
});
