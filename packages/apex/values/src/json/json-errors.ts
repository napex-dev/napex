// Jackson's error messages for malformed JSON text (cases json/024-028, 154-155): what it says, and where it says it was.

import { ApexException, NotImplementedError, type NativeContext } from '@napex/apex-model';
import { isIdentifier } from './json-chars.ts';
import { scanNumber } from './json-number.ts';

export const jsonError = (message: string) => new ApexException('System.JSONException', message);

const VALUE_EXPECTED = "expected a valid value (number, String, array, object, 'true', 'false' or 'null')";
const WORDS: Record<string, string> = { t: 'true', f: 'false', n: 'null', N: 'NaN' };

const codeOf = (c: string) => `'${c}' (code ${c.codePointAt(0)})`;

export const recordedAfterNumber = (c: string) => c.charCodeAt(0) < 127 || (c.charCodeAt(0) >= 160 && c.charCodeAt(0) <= 255);

export function separatorFault(c: string): string | undefined {
  if (c < ' ') return `Illegal character ((CTRL-CHAR, code ${c.charCodeAt(0)})): only regular white space (\\r, \\n, \\t) is allowed between tokens`;
  if (c === '/') return `Unexpected character (${codeOf(c)}): maybe a (non-standard) comment? (not recognized as one since Feature 'ALLOW_COMMENTS' not enabled for parser)`;
  return undefined;
}

export function fractionFault(src: string, at: number, part: 'point' | 'exponent'): string | undefined {
  const named = part === 'point' ? 'Decimal point' : 'Exponent indicator';
  const c = src[at];
  if (c === undefined) return part === 'point' ? `Unexpected character (${codeOf('.')}) in numeric value: ${named} not followed by a digit` : 'Unexpected end-of-inputexpected a digit for number exponent';
  if (c < ' ' || c > '~' || c === '[' || (part === 'exponent' && (src[at - 1] === '+' || src[at - 1] === '-'))) return undefined;
  return `Unexpected character (${codeOf(c)}) in numeric value: ${named} not followed by a digit`;
}

export function failAfterNumber(rd: Reading, at: number, kind: 'OBJECT' | 'ARRAY'): never {
  const c = rd.src[at]!;
  if (!recordedAfterNumber(c)) unrecorded(rd, 'text running on after a number');
  const fault = separatorFault(c);
  if (fault !== undefined) return failAt(rd, fault, at + 2);
  const close = kind === 'ARRAY' ? ']' : '}';
  const mismatched = c === (kind === 'ARRAY' ? '}' : ']');
  if (c !== '[' && !mismatched) return failChar(rd, at, `: was expecting comma to separate ${kind} entries`);
  if (rd.src.includes('\n')) unrecorded(rd, 'the location of an error in text of several lines');
  const found = mismatched ? `Unexpected close marker '${c}': expected '${close}' (for ${kind} starting at ` : "Unexpected character ('";
  throw jsonError(`${found}[line:1, column:${at + 2}]`);
}

export interface Reading {
  ctx: NativeContext;
  src: string;
  depth: number;
}

export function unrecorded(rd: Reading, what: string): never {
  throw new NotImplementedError(`JSON that is not well-formed (${what}); the org's message is not recorded`, rd.ctx.loc);
}

function place(rd: Reading, column: number): string {
  if (rd.src.includes('\n')) unrecorded(rd, 'the location of an error in text of several lines');
  return rd.depth === 0 ? `at input location [1,${column}]` : `at [line:1, column:${column}]`;
}

function failAt(rd: Reading, message: string, column: number): never {
  throw jsonError(`${message} ${place(rd, column)}`);
}

const eofColumn = (rd: Reading, afterNumber: boolean) => (afterNumber ? 3 : 2) * rd.src.length + 1;

export function failAtEnd(rd: Reading, message: string, afterNumber = false): never {
  return failAt(rd, message, eofColumn(rd, afterNumber));
}

export function failOpen(rd: Reading, kind: 'OBJECT' | 'ARRAY', between: boolean, afterNumber: boolean): never {
  if (between) return failAtEnd(rd, `Unexpected end-of-input within/between ${kind} entries`);
  if (rd.src.includes('\n')) unrecorded(rd, 'the location of an error in text of several lines');
  throw jsonError(`Unexpected end-of-input: expected close marker for ${kind} (from [line:1, column:${eofColumn(rd, afterNumber)}]`);
}

export function failChar(rd: Reading, at: number, tail: string): never {
  return failAt(rd, `Unexpected character (${codeOf(rd.src[at]!)})${tail}`, at + 2);
}

export function failValue(rd: Reading, at: number): never {
  const c = rd.src[at]!;
  return failChar(rd, at, c === '}' || c === ']' ? ': expected a value' : `: ${VALUE_EXPECTED}`);
}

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

function failToken(rd: Reading, start: number): never {
  let end = start;
  while (isIdentifier(rd.src[end])) end++;
  const message = `Unrecognized token '${rd.src.slice(start, end)}': was expecting `;
  return end >= rd.src.length ? failAtEnd(rd, message) : failAt(rd, message, end + 1);
}

export const startsWord = (c: string) => WORDS[c] !== undefined;

export function numberEnd(rd: Reading, start: number): number {
  const { src } = rd;
  const fraction = (at: number, part: 'point' | 'exponent'): never => {
    const fault = fractionFault(src, at, part);
    const atEnd = at >= src.length;
    if (fault === undefined || (atEnd && rd.depth > 0)) return unrecorded(rd, part === 'point' ? 'a decimal point without a digit' : 'an exponent without a digit');
    return atEnd ? failAtEnd(rd, fault) : failAt(rd, fault, start + 2);
  };
  return scanNumber(src, start, {
    minusWithoutDigit: () => unrecorded(rd, 'a minus sign without a digit'),
    leadingZero: (_, afterMinus) => (afterMinus ? unrecorded(rd, 'a leading zero after a minus sign') : failAt(rd, 'Invalid numeric value: Leading zeroes not allowed', start + 2)),
    pointWithoutDigit: (i) => fraction(i, 'point'),
    exponentWithoutDigit: (i) => fraction(i, 'exponent'),
  }).end;
}

export function failPlus(rd: Reading, at: number): never {
  if (at + 1 >= rd.src.length) unrecorded(rd, 'a plus sign at the end of the text');
  return failChar(rd, at + 1, ' in numeric value: expected digit (0-9) to follow minus sign, for valid numeric value');
}

export function failInString(rd: Reading, at: number, what: 'control' | 'escape' | 'hex'): never {
  const c = rd.src[at]!;
  if (what === 'control') return failAt(rd, `Illegal unquoted character ((CTRL-CHAR, code ${c.charCodeAt(0)})): has to be escaped using backslash to be included in string value`, at + 2);
  if (what === 'escape') return failAt(rd, `Unrecognized character escape ${codeOf(c)}`, at + 2);
  return failChar(rd, at, ': expected a hex-digit for character escape sequence');
}
