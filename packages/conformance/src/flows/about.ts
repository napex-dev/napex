// The map of the flow format an agent asks by name: an element, a type, a field, an enum or a value, each with how many real flows use it and which flows here show it.

import type { XmlNode } from '@napex/schema';
import { closest } from './closest.ts';
import { CONNECTOR_TYPE, FORMAT, VALUE_TYPE, type FlowUsage } from './flow-format.ts';
import { useOf } from './usage-count.ts';
import type { FormatField } from './wsdl.ts';

export interface Known {
  usage: FlowUsage;
  runs: ReadonlySet<string>;
  flows: readonly { name: string; xml: XmlNode; size: number }[];
}

const EXAMPLES = 3;
const SHOWN_VALUES = 45;
const CLOSED = new Set([VALUE_TYPE, CONNECTOR_TYPE, 'FlowMetadataValue']);
const SHORT: Record<string, string> = { [VALUE_TYPE]: "a literal, or ref('Name')", [CONNECTOR_TYPE]: "the name of the next element, 'Name'" };
const elementKinds = FORMAT.types.Flow!.filter((f) => f.many && FORMAT.types[f.type]);
const same = (a: string, b: string): boolean => a.toLowerCase() === b.toLowerCase();

const placesOf = (type: string): string[] => Object.entries(FORMAT.types).flatMap(([owner, fields]) => fields.filter((f) => f.type === type).map((f) => `${owner}.${f.name}`));

export function aboutText(word: string | undefined, { usage, runs, flows }: Known): string | undefined {
  const inFlows = (place: string): number => usage.fields[place] ?? 0;
  const share = (count: number): string => `${count} of ${usage.flows} real flows`;

  const examples = (place: string): string[] => {
    const showing = flows
      .filter(({ xml }) => {
        const { fields, values } = useOf(xml);
        return fields.has(place) || values.has(place);
      })
      .sort((a, b) => a.size - b.size)
      .slice(0, EXAMPLES);
    return showing.length ? [`  shown by: ${showing.map((f) => f.name).join(', ')}   (npm run -s flow -- read <name>)`] : ['  no flow of the conformance org shows it'];
  };

  const valuesOf = (place: string, type: string): string => {
    const values = FORMAT.enums[type]!;
    const used = values.map((v) => ({ v, n: usage.values[`${place}=${v}`] ?? 0 })).filter(({ n }) => n).sort((a, b) => b.n - a.n);
    const rest = values.filter((v) => !used.some((u) => u.v === v));
    const more = rest.length > SHOWN_VALUES ? `${rest.length} more: npm run -s flow -- about ${type}` : rest.join(', ');
    return [used.map(({ v, n }) => `${v} (${n})`).join(', '), more && `unused: ${more}`].filter(Boolean).join('; ');
  };

  const fieldLines = (type: string, indent: string, path: readonly string[]): string[] => {
    const fields = FORMAT.types[type]!;
    const wanted = (f: FormatField): boolean => (f.required && !f.filledIn) || (inFlows(`${type}.${f.name}`) > 0 && !f.filledIn);
    const lines = fields.filter(wanted).flatMap((f) => {
      const place = `${type}.${f.name}`;
      const kind = FORMAT.enums[f.type]?.length ? valuesOf(place, f.type) : SHORT[f.type] ?? f.type;
      const head = `${indent}${f.name}${f.required ? ' *' : ''}${f.many ? ' []' : ''}: ${kind}   in ${inFlows(place)}`;
      const opens = FORMAT.types[f.type] && !CLOSED.has(f.type) && !path.includes(f.type);
      return opens ? [head, ...fieldLines(f.type, `${indent}  `, [...path, f.type])] : [head];
    });
    const never = fields.filter((f) => !wanted(f) && !f.filledIn).map((f) => f.name);
    return never.length ? [...lines, `${indent}in no real flow: ${never.join(', ')}`] : lines;
  };

  const kindText = ({ name, type }: FormatField): string[] => {
    const runner = FORMAT.types[type]!.some((f) => f.name === 'locationX') && name !== 'start' ? (runs.has(name) ? '; Napex runs it, though an operator or input may be a Gap' : '; Napex has a Gap here') : '';
    return [`${name}: ${type}, in ${share(inFlows(`Flow.${name}`))}${runner}. * is required, [] a list; a count is of the flows that use that type's field in any element`, ...fieldLines(type, '  ', [type]), ...examples(`Flow.${name}`)];
  };

  if (!word) {
    const line = (f: FormatField): string => `  ${f.name}: in ${inFlows(`Flow.${f.name}`)}${FORMAT.types[f.type]!.some((own) => own.name === 'locationX') ? (runs.has(f.name) ? ', Napex runs it' : ', Napex has a Gap here') : ', a resource'}`;
    const kinds = [...elementKinds].sort((a, b) => inFlows(`Flow.${b.name}`) - inFlows(`Flow.${a.name}`));
    const used = kinds.filter((f) => inFlows(`Flow.${f.name}`));
    return [
      `What a flow holds, by how many of ${usage.flows} real flows use it. Name any of them, a type, a field, an enum or a value: npm run -s flow -- about recordLookups`,
      '  start: what starts the flow',
      ...used.map(line),
      `  in no real flow: ${kinds.filter((f) => !used.includes(f)).map((f) => f.name).join(', ')}`,
    ].join('\n');
  }

  const kind = FORMAT.types.Flow!.find((f) => FORMAT.types[f.type] && same(f.name, word));
  if (kind) return kindText(kind).join('\n');
  const type = Object.keys(FORMAT.types).find((t) => same(t, word));
  if (type) return [`${type}, held by ${placesOf(type).join(', ') || 'no other type'}. * is required`, ...fieldLines(type, '  ', [type])].join('\n');
  const enumName = Object.keys(FORMAT.enums).find((e) => same(e, word));
  if (enumName) return [`${enumName}: ${FORMAT.enums[enumName]!.join(', ')}`, ...placesOf(enumName).map((place) => `  ${place}: ${valuesOf(place, enumName).split('; unused')[0]}`)].join('\n');

  const [owner, own] = word.split('.');
  const fields = Object.entries(FORMAT.types).flatMap(([t, all]) => all.filter((f) => (own ? same(t, owner!) && same(f.name, own) : same(f.name, word))).map((f) => ({ place: `${t}.${f.name}`, f })));
  const values = Object.entries(FORMAT.enums).flatMap(([e, all]) => all.filter((v) => same(v, word)).flatMap((v) => placesOf(e).map((place) => `${place}=${v}`)));
  if (fields.length || values.length) {
    return [
      ...fields.flatMap(({ place, f }) => [`${place}${f.many ? ' []' : ''}: ${FORMAT.enums[f.type]?.length ? valuesOf(place, f.type) : f.type}, in ${share(inFlows(place))}`, ...examples(place)]),
      ...values.flatMap((place) => [`${place}: in ${share(usage.values[place] ?? 0)}`, ...examples(place)]),
    ].join('\n');
  }
  return undefined;
}

export const nearText = (word: string): string => closest(word, [...new Set([...Object.keys(FORMAT.types), ...Object.keys(FORMAT.enums), ...Object.values(FORMAT.types).flat().map((f) => f.name), ...Object.values(FORMAT.enums).flat()])]);
