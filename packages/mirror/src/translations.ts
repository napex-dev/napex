// Object translations from source: `objectTranslations/<Object>-<lang>/` (source format) or `objectTranslations/<Object>-<lang>.objectTranslation` (metadata API format) give an object's and its fields' labels in a language.

import type { ObjectTranslation } from '@napex/plugin-api';
import { qualify, unmanagedTokens } from './namespace.ts';
import type { SourceFile, SourceTree } from './source-tree.ts';
import { childText, childrenNamed, type XmlNode } from './xml.ts';

/** `Contact-es_MX` as the object and its language, split at the last `-`. */
function split(name: string): [object: string, language: string] | undefined {
  const at = name.lastIndexOf('-');
  return at > 0 ? [name.slice(0, at), name.slice(at + 1)] : undefined;
}

function applyObject(into: ObjectTranslation, xml: XmlNode): void {
  for (const c of childrenNamed(xml, 'caseValues')) {
    const value = childText(c, 'value');
    if (value === undefined) continue;
    if (childText(c, 'plural') === 'true') into.labelPlural = value;
    else into.label = value;
  }
  for (const f of [...childrenNamed(xml, 'fields'), ...childrenNamed(xml, 'standardFields')]) applyField(into, f);
}

function applyField(into: ObjectTranslation, xml: XmlNode): void {
  const name = childText(xml, 'name');
  const label = childText(xml, 'label');
  if (name && label) into.fields = { ...into.fields, [unmanagedTokens(name)]: label };
}

/** The labels the files give, a later file's over an earlier one's. */
function readTranslation(files: readonly SourceFile[]): ObjectTranslation {
  const translation: ObjectTranslation = { fields: {} };
  for (const file of files) {
    if (file.fileName.endsWith('.fieldTranslation-meta.xml')) applyField(translation, file.xml());
    else applyObject(translation, file.xml());
  }
  return translation;
}

/** A translation read when a label is first asked for: a project holds a file per field and language, and most runs have a user of none of them. */
function onFirstUse(read: () => ObjectTranslation): ObjectTranslation {
  let known: ObjectTranslation | undefined;
  const all = () => (known ??= read());
  return {
    get label() {
      return all().label;
    },
    get labelPlural() {
      return all().labelPlural;
    },
    get fields() {
      return all().fields;
    },
  };
}

/** An object's translations with a later folder's over them: a label the later one does not give stays. */
export function layerTranslations(a: Record<string, ObjectTranslation> | undefined, b: Record<string, ObjectTranslation> | undefined): Record<string, ObjectTranslation> | undefined {
  if (!a || !b) return b ?? a;
  const out = { ...a };
  for (const [language, later] of Object.entries(b)) {
    const earlier = a[language];
    out[language] = earlier
      ? onFirstUse(() => ({ label: later.label ?? earlier.label, labelPlural: later.labelPlural ?? earlier.labelPlural, fields: { ...earlier.fields, ...later.fields } }))
      : later;
  }
  return out;
}

/** The translations of every `objectTranslations` folder of the tree: object name, then language. */
export function objectTranslationsUnder(tree: SourceTree, namespace?: string): Map<string, Record<string, ObjectTranslation>> {
  const files = new Map<string, Map<string, SourceFile[]>>();
  for (const entry of tree.objectTranslations()) {
    const parts = split(entry.name);
    if (!parts) continue;
    const [object, language] = parts;
    const name = qualify(namespace, unmanagedTokens(object));
    let languages = files.get(name);
    if (!languages) files.set(name, (languages = new Map()));
    languages.set(language, [...(languages.get(language) ?? []), ...entry.files]);
  }
  return new Map([...files].map(([name, languages]) => [name, Object.fromEntries([...languages].map(([language, of]) => [language, onFirstUse(() => readTranslation(of))]))]));
}
