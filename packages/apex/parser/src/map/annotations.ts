// Mapper: annotations — what stands between an annotation's parentheses, read as the org reads it, one token a value, for the checker to refuse in the org's words; the grammar, which cannot read what the org refuses, is not shown it (hunt annotation-properties).

import { ApexLexer, type AnnotationContext, type ApexParser } from '@apexdevtools/apex-parser';
import type { Token as SourceToken } from 'antlr4';
import { NotImplementedError } from '@napex/apex-model';
import type * as A from '../ast.ts';
import type { Mapper } from './mapper.ts';
import { unreadString } from './string-escapes.ts';

type Token = { type: number; channel: number; text: string };
type Written = { inner: string[]; followedBy: string };
type List = { values: { name: string; text: string }[]; flaw?: A.ListFlaw };

const written = new WeakMap<object, Written>();
const NAME = /^(?!(?:true|false|null)$)[a-z_]\w*$/i;
const VALUE = /^(?:'.*'|true|false)$/is;

export function readAnnotationLists(parser: ApexParser): void {
  const stream = parser.getTokenStream() as unknown as { fill(): void; tokens: Token[] };
  stream.fill();
  const tokens = stream.tokens.filter((t) => t.channel === 0);
  tokens.forEach((at, i) => {
    if (at.type !== ApexLexer.ATSIGN || tokens[i + 2]?.type !== ApexLexer.LPAREN) return;
    const open = i + 2;
    const close = closing(tokens, open);
    if (close === undefined) return;
    written.set(at, { inner: tokens.slice(open + 1, close).map((t) => t.text), followedBy: tokens[close + 1]?.text ?? '<EOF>' });
    for (let k = open; k <= close; k++) tokens[k]!.channel = 1;
  });
}

function closing(tokens: Token[], open: number): number | undefined {
  let depth = 0;
  for (let i = open; i < tokens.length; i++) {
    if (tokens[i]!.type === ApexLexer.LPAREN) depth++;
    else if (tokens[i]!.type === ApexLexer.RPAREN && --depth === 0) return i;
  }
  return undefined;
}

function readList(inner: readonly string[]): List {
  const [first, second] = inner;
  if (first === undefined) return { values: [] };
  if (first.startsWith("'")) return { values: [{ name: 'value', text: first }], ...(second !== undefined && { flaw: { at: 'separator', found: second, unnamed: true } }) };
  if (!NAME.test(first)) return { values: [], flaw: { at: 'start', token: first } };
  return readPairs(inner);
}

function readPairs(inner: readonly string[]): List {
  const values: List['values'] = [];
  let flaw: A.ListFlaw | undefined;
  for (let i = 0; i < inner.length; ) {
    const name = inner[i]!;
    const equals = inner[i + 1] ?? ')';
    const text = inner[i + 2] ?? ')';
    if (name === ',') {
      flaw ??= { at: 'separator', found: name };
      i++;
      continue;
    }
    if (!NAME.test(name)) return { values, flaw: flaw ?? { at: 'separator', found: name } };
    if (equals !== '=') return { values, flaw: flaw ?? { at: 'name', name, next: equals } };
    values.push({ name, text });
    if (!VALUE.test(text)) return { values, flaw: flaw ?? { at: 'value', token: text, ...(NAME.test(text) && { next: inner[i + 3] ?? ')' }) } };
    i += 3;
  }
  return { values, ...(flaw && { flaw }) };
}

export function mapAnnotation(mp: Mapper, ctx: AnnotationContext): A.Annotation {
  const { inner = [], followedBy = '' } = written.get(ctx.start as SourceToken) ?? {};
  const { values, flaw } = readList(inner);
  const pairs = inner[0]?.startsWith("'") ? [] : values;
  const params = Object.fromEntries(pairs.map((v) => [v.name.toLowerCase(), v.text.replace(/^'(.*)'$/s, '$1')]));
  const loc = mp.loc(ctx);
  for (const text of inner) unreadString(text, 'an annotation', loc);
  if (flaw && mp.unworded) throw new NotImplementedError(`an annotation list refused in ${mp.unworded}`, loc);
  return { name: ctx.id().getText(), params, values, ...(flaw && { flaw }), followedBy, loc };
}
