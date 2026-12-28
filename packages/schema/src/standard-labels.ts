import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { brotliCompressSync, brotliDecompressSync, constants } from 'node:zlib';
import type { ObjectTranslation, StandardLabels } from '@napex/apex-model';

export interface LabelledObject {
  name: string;
  label?: string;
  labelPlural?: string;
  customSetting: boolean;
  fields: Record<string, string>;
}

const labelsFile = (apiVersion: string, language: string) => join('labels', `v${apiVersion}-${language}.json.br`);

const DERIVED = /^(\w+)__(share|history|changeevent)$/i;

const byName = <T>(entries: Iterable<[string, T]>): Record<string, T> => Object.fromEntries([...entries].sort(([a], [b]) => (a < b ? -1 : 1)));

function agreed(translations: readonly ObjectTranslation[]): ObjectTranslation {
  const shared = (of: (t: ObjectTranslation) => string | undefined) => {
    const labels = new Set(translations.flatMap((t) => of(t) ?? []));
    return labels.size === 1 ? [...labels][0] : undefined;
  };
  const names = new Set(translations.flatMap((t) => Object.keys(t.fields ?? {})));
  const label = shared((t) => t.label);
  const labelPlural = shared((t) => t.labelPlural);
  return {
    ...(label !== undefined && { label }),
    ...(labelPlural !== undefined && { labelPlural }),
    fields: byName([...names].flatMap((name): [string, string][] => {
      const field = shared((t) => t.fields?.[name]);
      return field === undefined ? [] : [[name, field]];
    })),
  };
}

export function standardLabelsOf(objects: readonly LabelledObject[]): StandardLabels {
  const labels = new Map(objects.map((o) => [o.name, o.label]));
  const standard = new Map<string, ObjectTranslation>();
  const kinds = new Map<string, ObjectTranslation[]>();
  for (const { name, label, labelPlural, customSetting, fields } of objects) {
    const own = byName(Object.entries(fields).filter(([field]) => !field.includes('__')));
    if (!name.includes('__')) {
      const known = standard.get(name);
      for (const [field, text] of Object.entries(own)) {
        const other = known?.fields?.[field];
        if (other !== undefined && other !== text) throw new Error(`two labels of ${name}.${field}: ${other} and ${text}`);
      }
      if (known && (known.label !== label || known.labelPlural !== labelPlural)) throw new Error(`two labels of ${name}: ${known.label} and ${label}`);
      standard.set(name, { ...(label && { label }), ...(labelPlural && { labelPlural }), fields: byName(Object.entries({ ...known?.fields, ...own })) });
      continue;
    }
    const kind = customSetting ? 'customsetting' : name.slice(name.lastIndexOf('__') + 2).toLowerCase();
    const parent = labels.get(`${DERIVED.exec(name)?.[1]}__c`);
    const pattern = (text: string | undefined) => (parent && text?.endsWith(parent) ? `${text.slice(0, -parent.length)}{0}` : undefined);
    kinds.set(kind, [...(kinds.get(kind) ?? []), { label: pattern(label), labelPlural: pattern(labelPlural), fields: own }]);
  }
  return { objects: byName(standard), customKinds: byName([...kinds].map(([kind, all]) => [kind, agreed(all)])) };
}

export function writeStandardLabels(apiVersion: string, language: string, labels: StandardLabels, dir: string): void {
  const file = join(dir, labelsFile(apiVersion, language));
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, brotliCompressSync(JSON.stringify(labels), { params: { [constants.BROTLI_PARAM_LGWIN]: constants.BROTLI_MAX_WINDOW_BITS } }));
}

const read = new Map<string, StandardLabels | undefined>();

export function readStandardLabels(apiVersion: string, language: string, dir: string): StandardLabels | undefined {
  const file = join(dir, labelsFile(apiVersion, language));
  if (!read.has(file)) read.set(file, /^\w+$/.test(language) && existsSync(file) ? (JSON.parse(brotliDecompressSync(readFileSync(file)).toString('utf8')) as StandardLabels) : undefined);
  return read.get(file);
}
