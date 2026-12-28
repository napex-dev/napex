// The custom metadata records of a folder of source: `customMetadata/<Type>.<Record>.md-meta.xml`.

import type { CustomMetadataRecord } from '@napex/apex-model';
import { qualify } from '../layering/namespace.ts';
import { typedValue } from './source-objects.ts';
import type { SourceTree } from './source-tree.ts';
import { childText, childrenNamed } from './xml.ts';

export function customMetadataUnder(tree: SourceTree, namespace?: string, unlabelled?: Set<CustomMetadataRecord>): Map<string, CustomMetadataRecord[]> {
  const customMetadata = new Map<string, CustomMetadataRecord[]>();
  for (const file of tree.files('customMetadata')) {
    const [type, recordName] = file.name.split('.') as [string, string | undefined];
    if (!recordName) continue;
    const [, prefix, developerName] = /^(?:(\w+?)__)?(.+)$/.exec(recordName)! as unknown as [string, string | undefined, string];
    const owner = prefix ?? namespace;
    const md = file.xml();
    const stated = childText(md, 'label');
    const label = stated ?? developerName;
    const record: CustomMetadataRecord = { DeveloperName: developerName, MasterLabel: label, Label: label, QualifiedApiName: owner ? `${owner}__${developerName}` : developerName, ...(owner && { NamespacePrefix: owner }) };
    for (const v of childrenNamed(md, 'values')) {
      const field = childText(v, 'field');
      const value = v.children.find((c) => c.name === 'value');
      if (field) record[qualify(namespace, field)] = value ? typedValue(value) : null;
    }
    if (stated === undefined) unlabelled?.add(record);
    const name = qualify(namespace, `${type}__mdt`);
    customMetadata.set(name, [...(customMetadata.get(name) ?? []), record]);
  }
  for (const records of customMetadata.values()) records.sort((a, b) => String(a.DeveloperName).localeCompare(String(b.DeveloperName)));
  return customMetadata;
}
