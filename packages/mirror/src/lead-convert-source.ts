// The lead field mapping of source: the `objectMapping` of `LeadConvertSettings/*.LeadConvertSetting-meta.xml`, the custom lead fields a conversion copies to the account, contact and opportunity it makes (case dml/342).

import type { LeadConvertMapping } from '@napex/plugin-api';
import type { SourceTree } from './source-tree.ts';
import { childText, childrenNamed } from './xml.ts';

/** The lead field mappings of every `LeadConvertSettings` folder of the tree, in file order. */
export function leadConvertMappingsUnder(tree: SourceTree): LeadConvertMapping[] {
  const out: LeadConvertMapping[] = [];
  for (const file of tree.files('leadConvertSetting')) {
    for (const object of childrenNamed(file.xml(), 'objectMapping')) {
      const output = childText(object, 'outputObject') ?? '';
      for (const field of childrenNamed(object, 'mappingFields')) out.push({ output, from: childText(field, 'inputField') ?? '', to: childText(field, 'outputField') ?? '' });
    }
  }
  return out;
}
