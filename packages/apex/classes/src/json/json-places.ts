// Where a JSON refusal points: at the token that leads to a value, or after the value itself (cases json/157-161).

import { at, type Node } from '@napex/apex-values';

const WHITESPACE = ' \t\r\n';

export function leadPlace({ ch, i, src }: NonNullable<Node['lead']>): string {
  if (ch === ',') return at(src, i - 1);
  let first = i + 1;
  while (first < src.length && WHITESPACE.includes(src[first]!)) first++;
  return at(src, first - 1);
}

export function placeAfter(n: Node): string {
  const { src, end } = n.token!;
  const readsOn = n.k === 'num' || n.k === 'bool';
  return at(src, end - 1, readsOn && end === src.length ? src.length : 0);
}

export const placeBefore = (n: Extract<Node, { k: 'str' }>): string => at(n.token!.src, n.pos - 1);
