import { ApexException } from './errors.ts';

// Record Ids (docs/explanation/design/data.md). An Id is 15 case-sensitive characters, the
// first three the object's key prefix, then three that make it
// case-insensitive: the 18-character Id Apex prints.

const SUFFIX = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ012345';

/** The three characters that turn a 15-character Id into its 18-character form. */
export function idSuffix(id15: string): string {
  let out = '';
  for (let chunk = 0; chunk < 3; chunk++) {
    let bits = 0;
    for (let i = 0; i < 5; i++) {
      const c = id15.charCodeAt(chunk * 5 + i);
      if (c >= 65 && c <= 90) bits |= 1 << i;
    }
    out += SUFFIX[bits];
  }
  return out;
}

/** Whether a string is an 18-character Id whose last three characters match the first fifteen. */
export function isId18(s: string): boolean {
  return /^[0-9A-Za-z]{18}$/.test(s) && idSuffix(s.slice(0, 15)) === s.slice(15);
}

/** Whether one text is the 15-character form of the Id the other writes with 18. */
export function isShortAndLongId(a: string, b: string): boolean {
  const [long, short] = a.length > b.length ? [a, b] : [b, a];
  return short.length === 15 && long.length === 18 && isId18(long) && long.slice(0, 15) === short;
}

/** Every 18-character Id in a text. */
export const ID18 = /\b[0-9A-Za-z]{18}\b/g;

/** Assignment accepts a noncanonical suffix. In core/033 the sixth character
 * is numeric on the accepted Ids and alphabetic on both rejected examples. */
export function isIdText(text: string): boolean {
  return /^[0-9A-Za-z]{5}[0-9][0-9A-Za-z]{9}([0-9A-Za-z]{3})?$/.test(text) || isId18(text);
}

/** Assignment and casts append the missing suffix and preserve a supplied one (sobjects/053-055, core/034). */
export function idFromText(text: string): string {
  if (!isIdText(text)) throw new ApexException('System.StringException', `Invalid id: ${text}`);
  return text.length === 15 ? text + idSuffix(text) : text;
}
