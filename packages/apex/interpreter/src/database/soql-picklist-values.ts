// Interpreter: the values of INCLUDES and EXCLUDES — written in parentheses, text or binds of one value each, and how the org refuses anything else (cases soql/560, 561).

import type * as A from '@napex/apex-parser';
import { ApexException, NotImplementedError, boolean, runtimeTypeName, type Value } from '@napex/apex-model';

const NOT_TEXT = boolean(true);

export const boundCollection = (v: Value | undefined): Extract<Value, { t: 'Ref' }> | undefined => (v?.t === 'Ref' && /^(List|Set)$/.test(v.v.type.name) ? v : undefined);

const refusal = (message: string) => new ApexException('System.QueryException', message);

export function picklistValues(v: A.SoqlValue, dynamic: boolean, valueOf: (v: A.SoqlValue) => Value, loc: A.Loc): Value[] {
  const refused = v.kind === 'list' ? v.items.map(itemRefusal).find((message) => message) : unlistedRefusal(v);
  if (refused && dynamic) throw refusal(refused);
  if (refused || v.kind !== 'list') throw new NotImplementedError('INCLUDES or EXCLUDES without a list of texts', loc);
  return v.items.map((item) => {
    if (item.kind === 'period' || item.kind === 'lastNDays') return NOT_TEXT;
    const value = valueOf(item);
    if (item.kind !== 'bind' || value === null || value.t === 'String') return value;
    if (!dynamic || !(boundCollection(value) || value.t === 'Integer')) throw new NotImplementedError(`INCLUDES or EXCLUDES with a bound ${runtimeTypeName(value)}`, loc);
    throw refusal(`Invalid bind expression type of ${runtimeTypeName(value).replace(/\bObject\b/g, 'ANY')} for column of type String`);
  });
}

function itemRefusal(item: A.SoqlValue): string | undefined {
  if (item.kind === 'literal' && item.literal.type === 'Null') return 'invalid operator';
  return item.kind === 'list' ? "unexpected token: '('" : undefined;
}

function unlistedRefusal(v: A.SoqlValue): string | undefined {
  if (v.kind === 'bind') return "missing value at ':'";
  if (v.kind === 'subquery') return "unexpected token: 'SELECT'";
  if (v.kind !== 'literal') return undefined;
  if (v.literal.type === 'Null') return "missing value at 'null'";
  return v.literal.type === 'String' ? "missing value at '''" : undefined;
}
