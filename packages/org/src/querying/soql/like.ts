// LIKE: whether a text meets a pattern, with its wildcards and escapes (cases soql/523-532).

import { NotImplementedError, type QueryCondition, type QueryOperand, type SourceLoc } from '@napex/apex-model';

const LONE_BACKSLASH = /(?<!\\)\\(?![\\%_])/g;
const UNFINISHED = /(?<!\\)(?:\\\\)*\\$/;

const escapedFully = (pattern: string): string => pattern.replace(LONE_BACKSLASH, '\\\\');

export function checkPatterns(c: QueryCondition | undefined, loc: SourceLoc): void {
  if (!c) return;
  if (c.kind === 'not') return checkPatterns(c.item, loc);
  if (c.kind !== 'compare') return c.items.forEach((item) => checkPatterns(item, loc));
  if (c.op === 'like' && textsOf(c.value).some((pattern) => UNFINISHED.test(escapedFully(pattern)))) throw new NotImplementedError('a LIKE pattern that ends with an escape', loc);
}

const textsOf = (value: QueryOperand): string[] => (Array.isArray(value) ? value : [value]).flatMap((v) => (v?.t === 'String' ? [v.v] : []));

export function like(text: string, pattern: string): boolean {
  const re = escapedFully(pattern).replace(/\\([\s\S])|([%_])|[.*+?^${}()|[\]]/g, (char, literal: string, wild: string) => (wild ? (wild === '%' ? '.*' : '.') : (literal ?? char).replace(/[\\.*+?^${}()|[\]]/, '\\$&')));
  return new RegExp(`^${re}$`, 'is').test(text);
}
