// LIKE: whether a text meets a pattern, with its wildcards and escapes (cases soql/523-532).

import { NotImplementedError } from '@napex/apex-model';

const LONE_BACKSLASH = /(?<!\\)\\(?![\\%_])/g;
const UNFINISHED = /(?<!\\)(?:\\\\)*\\$/;

export function like(text: string, pattern: string): boolean {
  const escaped = pattern.replace(LONE_BACKSLASH, '\\\\');
  if (UNFINISHED.test(escaped)) throw new NotImplementedError('a LIKE pattern that ends with an escape');
  const re = escaped.replace(/\\([\s\S])|([%_])|[.*+?^${}()|[\]]/g, (char, literal: string, wild: string) => (wild ? (wild === '%' ? '.*' : '.') : (literal ?? char).replace(/[\\.*+?^${}()|[\]]/, '\\$&')));
  return new RegExp(`^${re}$`, 'is').test(text);
}
