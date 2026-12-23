// The JSON number grammar, scanned once for the token reader and the error reader: where a number ends, and what each way it can be malformed is told to its caller.

import { isDigit } from './json-chars.ts';

/** What a reader does at each malformed number, given the index it stopped at: each throws. */
export interface NumberFaults {
  minusWithoutDigit(i: number, atEnd: boolean): never;
  leadingZero(i: number, afterMinus: boolean): never;
  pointWithoutDigit(i: number, atEnd: boolean): never;
  exponentWithoutDigit(i: number): never;
  trailingText(i: number): never;
}

/** The end of the number that starts at `start`, and whether it has a fraction or an exponent. */
export function scanNumber(src: string, start: number, faults: NumberFaults): { end: number; float: boolean } {
  let i = start;
  if (src[i] === '-') {
    i++;
    if (i >= src.length) faults.minusWithoutDigit(i, true);
    if (!isDigit(src[i])) faults.minusWithoutDigit(i, false);
  }
  if (src[i] === '0' && isDigit(src[i + 1])) faults.leadingZero(i, start !== i);
  while (isDigit(src[i])) i++;
  let float = false;
  if (src[i] === '.') {
    float = true;
    i++;
    if (i >= src.length) faults.pointWithoutDigit(i, true);
    if (!isDigit(src[i])) faults.pointWithoutDigit(i, false);
    while (isDigit(src[i])) i++;
  }
  if (src[i] === 'e' || src[i] === 'E') {
    float = true;
    i++;
    if (src[i] === '+' || src[i] === '-') i++;
    if (!isDigit(src[i])) faults.exponentWithoutDigit(i);
    while (isDigit(src[i])) i++;
  }
  if (i < src.length && !' \t\r\n,]}'.includes(src[i]!)) faults.trailingText(i);
  return { end: i, float };
}
