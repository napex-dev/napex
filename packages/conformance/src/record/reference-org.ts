// What an org assigns on its own, custom key prefixes and My Domain, written into a recording of the default variant as the reference org of org-data/ has it.

import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { ScratchOrg } from '../scratch-orgs/scratch-org.ts';

const ORG_DATA = fileURLToPath(new URL('../../org-data', import.meta.url));
const SUFFIXES = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ012345';
const CUSTOM_PREFIX = /(?<![A-Za-z0-9])([aem][0-9][0-9A-Za-z])((?:[0-9A-Za-z]{12}(?:[A-Z0-5]{3})?|xx[0-9A-Za-z]*)?)(?![A-Za-z0-9])/g;

const read = <T>(file: string): T => JSON.parse(readFileSync(`${ORG_DATA}/${file}`, 'utf8')) as T;

function referencePrefixes(): Map<string, string> {
  const assigned = Object.entries(read<{ keyPrefixes: Record<string, string> }>('org-assigned.json').keyPrefixes);
  const described = readdirSync(`${ORG_DATA}/objects`).map((f) => read<{ name: string; keyPrefix?: string }>(`objects/${f}`));
  return new Map([...described.flatMap((o): [string, string][] => (o.keyPrefix ? [[o.name, o.keyPrefix]] : [])), ...assigned]);
}

const suffixOf = (id: string): string =>
  [0, 5, 10].map((from) => SUFFIXES[[...id.slice(from, from + 5)].reduce((bits, c, i) => (/[A-Z]/.test(c) ? bits | (1 << i) : bits), 0)]).join('');

export interface ReferenceTerms {
  inReference<T>(recording: T): T;
  assertsPrefix(source: string): boolean;
}

export async function referenceTerms(org: ScratchOrg): Promise<ReferenceTerms> {
  const [{ sobjects }, { records }] = (await Promise.all([org.rest('/sobjects/'), org.rest(`/query?q=${encodeURIComponent('SELECT Domain FROM Domain')}`)])) as [
    { sobjects: { name: string; keyPrefix: string | null }[] },
    { records: { Domain: string }[] },
  ];
  const reference = referencePrefixes();
  const prefixes = new Map(
    sobjects.flatMap((o): [string, string][] => {
      const to = reference.get(o.name);
      return o.keyPrefix && to && to !== o.keyPrefix ? [[o.keyPrefix, to]] : [];
    }),
  );
  const domain = records[0]?.Domain.split('.')[0];
  const referenceDomain = read<{ orgDomain: string }>('org.json').orgDomain.split('.')[0]!;
  const inText = (text: string): string => {
    const renumbered = text.replace(CUSTOM_PREFIX, (whole, from: string, rest: string) => {
      const to = prefixes.get(from);
      if (!to) return whole;
      if (rest.length !== 15 || rest.slice(12) !== suffixOf(`${from}${rest.slice(0, 12)}`)) return `${to}${rest}`;
      return `${to}${rest.slice(0, 12)}${suffixOf(`${to}${rest.slice(0, 12)}`)}`;
    });
    return domain ? renumbered.replaceAll(domain, referenceDomain) : renumbered;
  };
  const walk = (value: unknown): unknown => {
    if (typeof value === 'string') return inText(value);
    if (Array.isArray(value)) return value.map(walk);
    if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, walk(v)]));
    return value;
  };
  const bound = [...prefixes.values()].join('|');
  return {
    inReference: <T>(recording: T) => walk(recording) as T,
    assertsPrefix: (source) => !!bound && new RegExp(`(?<![A-Za-z0-9])(${bound})(xx|[0-9]{12})`).test(source),
  };
}
