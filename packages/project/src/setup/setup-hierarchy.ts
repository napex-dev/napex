// Setup records of record visibility that source gives (docs/explanation/design/access.md): the role hierarchy (`<parentRole>`), the Groups every role has, and the members of public groups and queues (`<groupMembers>`, `<queueMembers>`).

import { childText, childrenNamed, type XmlNode } from '@napex/schema';
import { ROLE_GROUP_TYPES } from '@napex/org/saving';
import type { SetupBuilder } from './setup-users.ts';

export interface SourceXml {
  name: string;
  root: XmlNode;
}

const listed = (block: XmlNode, tag: string): string[] =>
  childrenNamed(block, tag)
    .flatMap((e) => (e.children.length ? e.children : [e]).map((c) => c.text.trim()))
    .filter(Boolean);

export function addRoleHierarchy(b: SetupBuilder, roles: SourceXml[], groups: SourceXml[]): void {
  for (const { name, root } of roles) {
    const role = b.find('UserRole', 'DeveloperName', name);
    const parent = childText(root, 'parentRole')?.trim();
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
  for (const { name, root } of groups) {
    const group = b.rows('Group').find((g) => g.DeveloperName === name && (g.Type === 'Regular' || g.Type === 'Queue'));
    if (!group) continue;
    group.DoesIncludeBosses = childText(root, 'doesIncludeBosses')?.trim() !== 'false';
    const block = root.children.find((c) => c.name === 'groupMembers' || c.name === 'queueMembers') ?? root;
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
