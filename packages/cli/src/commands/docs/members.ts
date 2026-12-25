// The documented members of the Apex reference: each method, constructor and property with its signature, and the sentences that speak of exceptions and of null.

import type { Block } from './blocks.ts';
import type { Section } from './sections.ts';

export interface Param {
  type: string;
  name: string;
}

export interface MemberDoc {
  namespace: string;
  className: string;
  name: string;
  signature: string;
  isStatic: boolean;
  params: Param[] | null;
  type: string | null;
  description: string;
  exceptions: string[];
  nulls: string[];
  page: number;
}

const KIND = /\s+(Class|Interface|Enum|Object|Exception)$/i;

export function typeNameOf(title: string): string | null {
  const m = /^([\w.]+)(?:<.*>)?\s+(?:Class|Interface|Enum)\b/i.exec(title);
  return m ? m[1]! : null;
}

export const namespaceOf = (section: Pick<Section, 'path' | 'title'>): string | null => /^([\w.]+) Namespace$/.exec([...section.path, section.title].find((t) => / Namespace$/.test(t)) ?? '')?.[1] ?? null;

function splitParams(list: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let cur = '';
  for (const ch of list) {
    if (ch === '<') depth++;
    if (ch === '>') depth--;
    if (ch === ',' && depth === 0) {
      out.push(cur);
      cur = '';
    } else cur += ch;
  }
  return [...out, cur].map((p) => p.trim()).filter(Boolean);
}

const MODIFIERS = /^(?:(?:public|global|private|protected|static|virtual|abstract|override|webservice|final)\s+)+/i;

export function parseSignature(printed: string): { name: string | null; isStatic: boolean; params: Param[] | null; type: string | null } {
  const text = printed.replace(/\s+/g, ' ').trim();
  const modifiers = MODIFIERS.exec(text)?.[0] ?? '';
  const rest = text.slice(modifiers.length).replace(/\s*\{.*$/, '').replace(/;$/, '').trim();
  const isStatic = /\bstatic\b/i.test(modifiers);
  const open = rest.indexOf('(');
  const head = (open < 0 ? rest : rest.slice(0, open)).trim();
  const constructed = open >= 0 ? /^(?:\w+\.)*(\w+)(?:<.*>)?$/.exec(head) : null;
  const m = constructed ? [head, undefined, constructed[1]!] : /^(?:(.*[\s>\]])\s*)?([A-Za-z_]\w*)$/.exec(head);
  if (!m) return { name: null, isStatic, params: null, type: null };
  const type = m[1]?.replace(/\s+/g, ' ').replace(/\s*([<>,[\]])\s*/g, '$1').trim() || null;
  if (open < 0) return { name: m[2]!, isStatic, params: null, type };
  const params = splitParams(rest.slice(open + 1).replace(/\)[^)]*$/, '')).map((p) => {
    const at = /^(.*[\s>\]])\s*(\w+)$/.exec(p);
    return at ? { type: at[1]!.replace(/\s*([<>,[\]])\s*/g, '$1').trim(), name: at[2]! } : { type: p, name: '' };
  });
  return { name: m[2]!, isStatic, params, type };
}

function sentencesOf(blocks: Block[]): string[] {
  const texts = blocks.flatMap((b) => (b.kind === 'text' ? [b.text] : b.kind === 'table' ? b.rows.map((r) => r.join(': ')) : []));
  return texts.flatMap((t) => t.split(/(?<=[.!?])\s+(?=[A-Z"'“])/)).map((s) => s.trim());
}

const SPEAKS_OF_EXCEPTION = /exception|\bthrow(s|n)?\b|\berrors?\b|\bfails?\b/i;
const SPEAKS_OF_NULL = /\bnull\b/i;

const PARTS = new Set(['signature', 'parameters', 'return value', 'property value', 'usage', 'example', 'examples', 'versioned behavior changes', 'syntax', 'see also', 'type', 'exceptions', 'considerations']);

export function membersOf(section: Section): MemberDoc[] {
  const namespace = namespaceOf(section);
  const owner = [...section.path, section.title].map(typeNameOf).filter((t) => t !== null).at(-1);
  if (!namespace || !owner) return [];
  const parts: { title: string; page: number; blocks: Block[] }[] = [{ title: section.title, page: section.page, blocks: [] }];
  for (const b of section.blocks) {
    if (b.kind === 'heading' && !PARTS.has(b.text.toLowerCase()) && !/ (Example|Methods|Properties|Constructors)s?$/i.test(b.text)) parts.push({ title: b.text, page: b.page, blocks: [] });
    else parts.at(-1)!.blocks.push(b);
  }
  return parts.flatMap(({ title, page, blocks }) => {
    const at = blocks.findIndex((b) => b.kind === 'heading' && b.text.toLowerCase() === 'signature');
    if (at < 0) return [];
    const after = blocks.findIndex((b, i) => i > at && b.kind === 'heading');
    const under = blocks.slice(at + 1, after < 0 ? undefined : after);
    const printed = (under.some((b) => b.kind === 'code') ? under.filter((b) => b.kind === 'code') : under)
      .flatMap((b) => (b.kind === 'code' ? b.lines.map((l) => l.trim()) : b.kind === 'text' ? [b.text] : []))
      .join(' ')
      .replace(/\s+/g, ' ')
      .replace(/\( /g, '(')
      .trim();
    const sig = parseSignature(printed);
    const sentences = sentencesOf(blocks);
    const description = blocks.slice(0, at).flatMap((b) => (b.kind === 'text' ? [b.text] : [])).join(' ');
    return [
      {
        namespace,
        className: owner,
        name: sig.name ?? title.replace(/\(.*$/, '').replace(KIND, '').trim(),
        signature: printed,
        isStatic: sig.isStatic,
        params: sig.params,
        type: sig.type,
        description,
        exceptions: sentences.filter((s) => SPEAKS_OF_EXCEPTION.test(s)),
        nulls: sentences.filter((s) => SPEAKS_OF_NULL.test(s)),
        page,
      },
    ];
  });
}
