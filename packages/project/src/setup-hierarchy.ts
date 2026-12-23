// Setup records of record visibility that source gives (docs/explanation/design/access.md): the role hierarchy (`<parentRole>`), the Groups every role has, and the members of public groups and queues (`<groupMembers>`, `<queueMembers>`).

import type { SetupBuilder } from './setup-users.ts';

/** A role or group file's metadata name and its text. */
export interface SourceXml {
  name: string;
  xml: string;
}

/** The Group Types the org makes for each role (stdlib/src/platform/setup-rows.ts makes the same for a role saved by DML). */
const ROLE_GROUP_TYPES = ['Role', 'RoleAndSubordinates', 'RoleAndSubordinatesInternal'];

/** The names a member block lists under a tag: `<roles><role>A</role></roles>` and `<roles>A</roles>` both give A. */
function listed(block: string, tag: string): string[] {
  const out: string[] = [];
  for (const m of block.matchAll(new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`, 'g'))) {
    const children = [...m[1]!.matchAll(/<(\w+)>([\s\S]*?)<\/\1>/g)].map((c) => c[2]!.trim());
    out.push(...(children.length ? children : [m[1]!.trim()]));
  }
  return out.filter(Boolean);
}

/** The ParentRoleId of each role, the Groups of each role, and a GroupMember for each member a group or queue lists that source defines. */
export function addRoleHierarchy(b: SetupBuilder, roles: SourceXml[], groups: SourceXml[]): void {
  for (const { name, xml } of roles) {
    const role = b.find('UserRole', 'DeveloperName', name);
    const parent = /<parentRole>([\s\S]*?)<\/parentRole>/.exec(xml)?.[1]?.trim();
    const parentRow = parent ? b.find('UserRole', 'DeveloperName', parent) : undefined;
    if (role && parentRow) role.ParentRoleId = parentRow.Id!;
  }
  for (const role of b.rows('UserRole')) {
    for (const type of ROLE_GROUP_TYPES) {
      b.add('Group', { Id: b.idOf('00G'), DeveloperName: String(role.DeveloperName), Type: type, RelatedId: role.Id!, DoesIncludeBosses: true, DoesSendEmailToMembers: false });
    }
  }
  const roleGroup = (role: string, type: string) => {
    const row = b.find('UserRole', 'DeveloperName', role);
    return row && b.rows('Group').find((g) => g.Type === type && g.RelatedId === row.Id);
  };
  for (const { name, xml } of groups) {
    const group = b.rows('Group').find((g) => g.DeveloperName === name && (g.Type === 'Regular' || g.Type === 'Queue'));
    if (!group) continue;
    // A group of source includes the bosses of its members unless it says otherwise, as one saved by DML does (case tests/Tst_SharingRules).
    group.DoesIncludeBosses = /<doesIncludeBosses>\s*false\s*<\/doesIncludeBosses>/.test(xml) ? false : true;
    const block = /<(?:groupMembers|queueMembers)>([\s\S]*?)<\/(?:groupMembers|queueMembers)>/.exec(xml)?.[1] ?? '';
    const members = [
      ...listed(block, 'publicGroups').map((n) => b.rows('Group').find((g) => g.DeveloperName === n && g.Type === 'Regular')),
      ...listed(block, 'roles').map((n) => roleGroup(n, 'Role')),
      ...listed(block, 'roleAndSubordinates').map((n) => roleGroup(n, 'RoleAndSubordinates')),
      ...listed(block, 'roleAndSubordinatesInternal').map((n) => roleGroup(n, 'RoleAndSubordinatesInternal')),
      ...listed(block, 'users').map((n) => b.find('User', 'Username', n)),
    ];
    for (const member of members) if (member) b.add('GroupMember', { Id: b.idOf('011'), GroupId: group.Id!, UserOrGroupId: member.Id! });
  }
}
