// Jackson's error messages for malformed JSON text (cases json/024-028): what it says, and where it says it was.

import { ApexException, NotImplementedError, type NativeContext } from '@napex/plugin-api';
import { isIdentifier } from './json-chars.ts';
import { scanNumber } from './json-number.ts';

export const jsonError = (message: string) => new ApexException('System.JSONException', message);

const VALUE_EXPECTED = "expected a valid value (number, String, array, object, 'true', 'false' or 'null')";
const WORDS: Record<string, string> = { t: 'true', f: 'false', n: 'null', N: 'NaN' };

const codeOf = (c: string) => `'${c}' (code ${c.codePointAt(0)})`;

/** The text being read and how deep it is: Jackson words a location in a root-level value differently from one inside a container. */
export interface Reading {
  ctx: NativeContext;
  src: string;
  depth: number;
}

/** What the org has not recorded: stops with a gap instead of a guessed message. */
export function unrecorded(rd: Reading, what: string): never {
  throw new NotImplementedError(`JSON that is not well-formed (${what}); the org's message is not recorded`, rd.ctx.loc);
}

function place(rd: Reading, column: number): string {
  if (rd.src.includes('\n')) unrecorded(rd, 'the location of an error in text of several lines');
  return rd.depth === 0 ? `at input location [1,${column}]` : `at [line:1, column:${column}]`;
}

/** An error at a one-based column. */
export function failAt(rd: Reading, message: string, column: number): never {
  throw jsonError(`${message} ${place(rd, column)}`);
}

/** The column the org reports at the end of the text: twice its length plus one, three times when a number was being read. */
const eofColumn = (rd: Reading, afterNumber: boolean) => (afterNumber ? 3 : 2) * rd.src.length + 1;

export function failAtEnd(rd: Reading, message: string, afterNumber = false): never {
  return failAt(rd, message, eofColumn(rd, afterNumber));
}

/** The end of the text where an object or array is still open: `between` when an entry is half written. */
export function failOpen(rd: Reading, kind: 'OBJECT' | 'ARRAY', between: boolean, afterNumber: boolean): never {
  if (between) return failAtEnd(rd, `Unexpected end-of-input within/between ${kind} entries`);
  if (rd.src.includes('\n')) unrecorded(rd, 'the location of an error in text of several lines');
  throw jsonError(`Unexpected end-of-input: expected close marker for ${kind} (from [line:1, column:${eofColumn(rd, afterNumber)}]`);
}

/** The character at `at` is not what the grammar allows there; `tail` says what it expected (it starts with the separator). */
export function failChar(rd: Reading, at: number, tail: string): never {
  return failAt(rd, `Unexpected character (${codeOf(rd.src[at]!)})${tail}`, at + 2);
}

/** A character where a value belongs but none can start. */
export function failValue(rd: Reading, at: number): never {
  const c = rd.src[at]!;
  return failChar(rd, at, c === '}' || c === ']' ? ': expected a value' : `: ${VALUE_EXPECTED}`);
}

/** Where `true`, `false`, `null` or `NaN` starts: its end, or the error for a word that is not that. */
export function wordEnd(rd: Reading, start: number): number {
  const { src } = rd;
  const word = WORDS[src[start]!]!;
  for (let k = 0; k < word.length; k++) {
    if (start + k >= src.length) failAtEnd(rd, 'Unexpected end-of-input in a value');
    if (src[start + k] !== word[k]) return failToken(rd, start);
  }
  const end = start + word.length;
  if (isIdentifier(src[end])) return failToken(rd, start);
  if (word === 'NaN') return failAt(rd, "Non-standard token 'NaN': enable JsonParser.Feature.ALLOW_NON_NUMERIC_NUMBERS to allow", end + 1);
  return end;
}

/** A word that runs on as an identifier; Jackson names all of it and stands after it. */
function failToken(rd: Reading, start: number): never {
  let end = start;
  while (isIdentifier(rd.src[end])) end++;
  const message = `Unrecognized token '${rd.src.slice(start, end)}': was expecting `;
  return end >= rd.src.length ? failAtEnd(rd, message) : failAt(rd, message, end + 1);
}

export const startsWord = (c: string) => WORDS[c] !== undefined;

/** Where the number starting at `start` ends; a malformed one is an error. */
export function numberEnd(rd: Reading, start: number): number {
  const { src } = rd;
  return scanNumber(src, start, {
    minusWithoutDigit: () => unrecorded(rd, 'a minus sign without a digit'),
    leadingZero: (_, afterMinus) => (afterMinus ? unrecorded(rd, 'a leading zero after a minus sign') : failAt(rd, 'Invalid numeric value: Leading zeroes not allowed', start + 2)),
    pointWithoutDigit: (i, atEnd) =>
      atEnd ? unrecorded(rd, 'a decimal point at the end of the text') : failAt(rd, `Unexpected character (${codeOf(src[i]!)}) in numeric value: Decimal point not followed by a digit`, start + 2),
    exponentWithoutDigit: () => unrecorded(rd, 'an exponent without a digit'),
    trailingText: () => unrecorded(rd, 'text running on after a number'),
  }).end;
}

/** A `+` where a number would start: Jackson reads on to the next character and finds no digit after a minus sign. */
export function failPlus(rd: Reading, at: number): never {
  if (at + 1 >= rd.src.length) unrecorded(rd, 'a plus sign at the end of the text');
  return failChar(rd, at + 1, ' in numeric value: expected digit (0-9) to follow minus sign, for valid numeric value');
}

/** The error for a bad character in a string: a control character, or an escape that is not one. */
export function failInString(rd: Reading, at: number, what: 'control' | 'escape' | 'hex'): never {
  const c = rd.src[at]!;
  if (what === 'control') return failAt(rd, `Illegal unquoted character ((CTRL-CHAR, code ${c.charCodeAt(0)})): has to be escaped using backslash to be included in string value`, at + 2);
  if (what === 'escape') return failAt(rd, `Unrecognized character escape ${codeOf(c)}`, at + 2);
  return failChar(rd, at, ': expected a hex-digit for character escape sequence');
}
