// Feature parameters: reading `featureParameters/<Name>.featureParameter{Boolean,Integer,Date}-meta.xml` from source folders, with the value each starts at (case featuremgmt/008).

import type { SourceFolder } from '@napex/schema';
import type { FeatureParameter } from '@napex/apex-model';

export function readFeatureParameters(folders: readonly SourceFolder[]): ReadonlyMap<string, FeatureParameter> {
  const out = new Map<string, FeatureParameter>();
  for (const { tree, namespace } of folders) {
    const prefix = namespace ? `${namespace.toLowerCase()}.` : '';
    for (const file of tree.files('featureParameter')) {
      const kind = /\.featureParameter(Boolean|Integer|Date)-meta\.xml$/.exec(file.fileName)![1] as FeatureParameter['type'];
      const value = /<value>([\s\S]*?)<\/value>/.exec(file.text())?.[1]?.trim() ?? '';
      out.set(prefix + file.name.toLowerCase(), { name: file.name, type: kind, value });
    }
  }
  return out;
}
