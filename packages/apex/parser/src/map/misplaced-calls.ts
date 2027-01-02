// Mapper: misplaced-calls — a function inside another one of a query, or convertTimezone alone: the grammar stops at its parenthesis, and the org names the call (cases compile/329, soql/569, 570, tests/Tst_DateFunctionForms).

import { isDateFunction } from '@napex/apex-model';

interface Token {
  text: string;
  channel: number;
  tokenIndex: number;
}

const FUNCTION = /^(?:avg|count|count_distinct|format|grouping|max|min|sum|tolabel|convertcurrency|converttimezone)$/i;
const isFunction = (name: string) => FUNCTION.test(name) || isDateFunction(name);

export function misplacedCall(recognizer: unknown, offending: unknown): { message: string; nestedIn: 'select' | 'clause' } | undefined {
  const stop = offending as Partial<Token> | undefined;
  if (stop?.text !== '(' || stop.tokenIndex === undefined) return undefined;
  const { tokens = [] } = (recognizer as { _input?: { tokens?: Token[] } })._input ?? {};
  const before = tokens.slice(0, stop.tokenIndex).filter((t) => t.channel === 0).map((t) => t.text);
  const called = before.at(-1) ?? '';
  const isNested = before.at(-2) === '(' && isFunction(before.at(-3) ?? '');
  const message = messageOf(called, isNested);
  const clause = before.filter((text) => /^(select|from)$/i.test(text)).at(-1);
  return message && clause ? { message, nestedIn: clause.toLowerCase() === 'select' ? 'select' : 'clause' } : undefined;
}

function messageOf(called: string, isNested: boolean): string | undefined {
  if (isNested && isDateFunction(called)) return `nested functional syntax can only be used in the following manner: date_function(convertTimezone(columnName)): ${called.toUpperCase()}`;
  return !isNested && called.toLowerCase() === 'converttimezone' ? 'Invalid aggregate function: convertTimezone' : undefined;
}
