// The custom metadata records of a folder of source: `customMetadata/<Type>.<Record>.md-meta.xml`.

import type { CustomMetadataRecord } from '@napex/plugin-api';
import { qualify } from './namespace.ts';
import { typedValue } from './source-objects.ts';
import type { SourceTree } from './source-tree.ts';
import { childText, childrenNamed } from './xml.ts';

/** The records by type (`Widget__mdt`), each type's in the order of their names. A package's carry its `namespace`. */
export function customMetadataUnder(tree: SourceTree, namespace?: string): Map<string, CustomMetadataRecord[]> {
  const customMetadata = new Map<string, CustomMetadataRecord[]>();
  for (const file of tree.files('customMetadata')) {
    // <Type>.<Record>.md-meta.xml, where Type is the type's name without __mdt.
    const [type, recordName] = file.name.split('.') as [string, string | undefined];
    if (!recordName) continue;
    // `ns__Record` is the org's version of a package's own record (a developer name never holds two underscores in a row): the values a subscriber set on it.
    const [, prefix, developerName] = /^(?:(\w+?)__)?(.+)$/.exec(recordName)! as unknown as [string, string | undefined, string];
    const owner = prefix ?? namespace;
    const md = file.xml();
    const label = childText(md, 'label') ?? developerName;
    // A library's record is another component than the project's of its name, and the org names it with the namespace.
    const record: CustomMetadataRecord = { DeveloperName: developerName, MasterLabel: label, Label: label, QualifiedApiName: owner ? `${owner}__${developerName}` : developerName, ...(owner && { NamespacePrefix: owner }) };
    for (const v of childrenNamed(md, 'values')) {
      const field = childText(v, 'field');
      const value = v.children.find((c) => c.name === 'value');
      if (field) record[qualify(namespace, field)] = value ? typedValue(value) : null;
    }
    const name = qualify(namespace, `${type}__mdt`);
    customMetadata.set(name, [...(customMetadata.get(name) ?? []), record]);
  }
  for (const records of customMetadata.values()) records.sort((a, b) => String(a.DeveloperName).localeCompare(String(b.DeveloperName)));
  return customMetadata;
}
