// JSON.deserialize into an Id: the text it takes, and how a refusal words it (cases json/158, 160, 161).

import { NO_ID, idSuffix, idValue, isIdText, shortIdValue, type Value } from '@napex/apex-model';
import { jsonError, type Node } from '@napex/apex-values';
import { leadPlace, placeAfter } from './json-places.ts';

function heldId(text: string, place: () => string): string {
  if (text === '') return text;
  if (text.length === 18) {
    if (idSuffix(text.slice(0, 15)) === text.slice(15)) return text;
    throw jsonError(`malformed id ${text} at ${place()}`);
  }
  if (text.length === 15 && (isIdText(text) || text === NO_ID)) return text + idSuffix(text);
  throw jsonError(`bad id ${text} at ${place()}`);
}

export function readId(n: Exclude<Node, { k: 'null' }>): Value {
  if (n.k === 'obj' || n.k === 'arr') {
    if (n.lead) throw jsonError('Illegal value for primitive');
    throw jsonError(`bad id ${n.k === 'obj' ? '{ at ' : ''}${placeAfter(n)}`);
  }
  return shortIdValue(heldId(n.k === 'str' ? n.v : n.k === 'num' ? n.text : String(n.v), () => placeAfter(n)));
}

export function readIdKey(text: string, lead: NonNullable<Node['lead']>): Value {
  const id = heldId(text, () => leadPlace(lead));
  return idValue(id.startsWith(NO_ID) ? NO_ID : id);
}
