import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { diskTree, schemaFromSource } from '@napex/schema';
import { openProject } from '@napex/project';

const META = 'force-app/main/default';

function sfdx(files: Record<string, string>) {
  const dir = mkdtempSync(join(tmpdir(), 'napex-hierarchy-'));
  const put = (path: string, body: string) => {
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(join(dir, path), body);
  };
  put('sfdx-project.json', JSON.stringify({ packageDirectories: [{ path: 'force-app', default: true }], sourceApiVersion: '68.0' }));
  for (const [path, body] of Object.entries(files)) put(path, body);
  return dir;
}

const rowsOf = (dir: string, sobject: string) => openProject(dir, {}).setupRecords('005SB1000000001AAA').find((s) => s.sobject === sobject)?.rows ?? [];

describe('record visibility from source (docs/explanation/design/access.md)', () => {
  it('gives a role its parent and its groups, and a public group its members', () => {
    const dir = sfdx({
      [`${META}/roles/Top.role-meta.xml`]: '<Role><name>Top</name></Role>',
      [`${META}/roles/Low.role-meta.xml`]: '<Role><name>Low</name><parentRole>Top</parentRole></Role>',
      [`${META}/groups/Team.group-meta.xml`]: '<Group><name>Team</name><doesIncludeBosses>false</doesIncludeBosses><groupMembers><roleAndSubordinates><roleAndSubordinate>Low</roleAndSubordinate></roleAndSubordinates></groupMembers></Group>',
    });
    const roles = rowsOf(dir, 'UserRole');
    expect(roles.find((r) => r.DeveloperName === 'Low')!.ParentRoleId).toBe(roles.find((r) => r.DeveloperName === 'Top')!.Id);
    const groups = rowsOf(dir, 'Group');
    expect(groups.filter((g) => g.DeveloperName === 'Low').map((g) => g.Type)).toEqual(['Role', 'RoleAndSubordinates', 'RoleAndSubordinatesInternal']);
    const team = groups.find((g) => g.DeveloperName === 'Team')!;
    expect(team.DoesIncludeBosses).toBe(false);
    const sub = groups.find((g) => g.DeveloperName === 'Low' && g.Type === 'RoleAndSubordinates')!;
    expect(rowsOf(dir, 'GroupMember')).toEqual([expect.objectContaining({ GroupId: team.Id, UserOrGroupId: sub.Id })]);
  });

  it('reads the owner-based and criteria-based sharing rules of an object', () => {
    const dir = sfdx({
      [`${META}/sharingRules/Widget__c.sharingRules-meta.xml`]:
        '<SharingRules><sharingOwnerRules><fullName>Own</fullName><accessLevel>Edit</accessLevel><sharedTo><group>To</group></sharedTo><sharedFrom><roleAndSubordinates>Low</roleAndSubordinates></sharedFrom></sharingOwnerRules>' +
        '<sharingCriteriaRules><fullName>Crit</fullName><accessLevel>Read</accessLevel><sharedTo><role>Top</role></sharedTo></sharingCriteriaRules></SharingRules>',
    });
    const widget = schemaFromSource(diskTree(dir)).objects.find((o) => o.name === 'Widget__c');
    expect(widget?.sharingRules).toEqual([
      { type: 'criteria', name: 'Crit', access: 'Read', to: { kind: 'role', name: 'Top' } },
      { type: 'owner', name: 'Own', access: 'Edit', to: { kind: 'group', name: 'To' }, from: { kind: 'roleAndSubordinates', name: 'Low' } },
    ]);
  });
});
