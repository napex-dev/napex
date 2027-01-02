// Custom labels: reading `*.labels-meta.xml` and `*.label-meta.xml` from source folders (docs/explanation/design/project.md keeps the schema out of it).

import { PLATFORM_LABELS } from './platform-labels.ts';
import { childText, childrenNamed, parseXml, type SourceFolder, type SourceTree, type XmlNode } from '@napex/schema';

function valuesOf(labels: readonly XmlNode[]): Map<string, string> {
  const out = new Map<string, string>();
  for (const label of labels) {
    const name = childText(label, 'fullName')?.trim();
    if (name) out.set(name.toLowerCase(), childText(label, 'value') ?? '');
  }
  return out;
}

export function parseLabels(xml: string): Map<string, string> {
  return valuesOf(childrenNamed(parseXml(xml), 'labels'));
}

function labelsOf(tree: SourceTree): XmlNode[] {
  return [...tree.files('labels').flatMap((file) => childrenNamed(file.xml(), 'labels')), ...tree.files('label').map((file) => file.xml())];
}

export function readLabels(sources: readonly SourceFolder[]): Map<string, string> {
  const out = new Map<string, string>(PLATFORM_LABELS);
  for (const { tree, namespace } of sources) {
    const prefix = namespace ? `${namespace.toLowerCase()}.` : '';
    for (const [name, value] of valuesOf(labelsOf(tree))) out.set(prefix + name, value);
  }
  return out;
}

export function readTranslatedLabels(sources: readonly SourceFolder[]): Set<string> {
  const out = new Set<string>();
  for (const { tree, namespace } of sources) {
    const prefix = namespace ? `${namespace.toLowerCase()}.` : '';
    const add = (name: string | undefined): void => void (name && out.add(prefix + name.trim().toLowerCase()));
    for (const label of labelsOf(tree)) {
      if ((childText(label, 'language')?.trim() || 'en_US') !== 'en_US') add(childText(label, 'fullName'));
    }
    for (const file of tree.files('translations')) {
      for (const label of childrenNamed(parseXml(file.text()), 'customLabels')) add(childText(label, 'name'));
    }
  }
  return out;
}
