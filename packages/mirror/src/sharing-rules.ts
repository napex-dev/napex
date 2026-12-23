// Sharing rules from source (docs/explanation/design/access.md): `sharingRules/<Object>.sharingRules-meta.xml` holds an object's criteria-based and owner-based rules, with the groups and roles they read from and share to.

import type { SharingParty, SharingRule } from '@napex/plugin-api';
import { qualify } from './namespace.ts';
import { ruleName } from './rules.ts';
import type { SourceTree } from './source-tree.ts';
import { childText, childrenNamed, type XmlNode } from './xml.ts';

const KINDS = ['group', 'role', 'roleAndSubordinates', 'roleAndSubordinatesInternal', 'allInternalUsers'] as const;

/** The party a `sharedTo` or `sharedFrom` block names: its first child that names a group or a role. */
function partyOf(block: XmlNode | undefined): SharingParty | undefined {
  if (!block) return undefined;
  for (const kind of KINDS) {
    const name = childText(block, kind);
    if (name !== undefined) return { kind, name };
  }
  return undefined;
}

/** The sharing rules of every `sharingRules` folder of the tree, by object. */
export function sharingRulesUnder(tree: SourceTree, namespace?: string): Map<string, SharingRule[]> {
  const out = new Map<string, SharingRule[]>();
  for (const file of tree.files('sharingRules')) {
    const object = qualify(namespace, file.name);
    const xml = file.xml();
    const rules: SharingRule[] = [];
    for (const [type, tag] of [['criteria', 'sharingCriteriaRules'], ['owner', 'sharingOwnerRules']] as const) {
      for (const r of childrenNamed(xml, tag)) {
        const to = partyOf(childrenNamed(r, 'sharedTo')[0]);
        if (!to) continue;
        const from = type === 'owner' ? partyOf(childrenNamed(r, 'sharedFrom')[0]) : undefined;
        rules.push({ type, name: ruleName(namespace, childText(r, 'fullName') ?? ''), access: childText(r, 'accessLevel') ?? 'Read', to, ...(from && { from }) });
      }
    }
    if (rules.length) out.set(object, [...(out.get(object) ?? []), ...rules]);
  }
  return out;
}
