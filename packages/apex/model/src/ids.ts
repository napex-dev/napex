// Record Ids: the 15- and 18-character forms, their checksum and their key prefix (docs/explanation/design/data.md).
import { ApexException } from './errors.ts';

const SUFFIX = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ012345';

export const shortId = (id: string): string => id.slice(0, 15);

export const sameId = (a: string, b: string): boolean => shortId(a) === shortId(b);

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

export function isId18(s: string): boolean {
  return /^[0-9A-Za-z]{18}$/.test(s) && idSuffix(s.slice(0, 15)) === s.slice(15);
}

export function isShortAndLongId(a: string, b: string): boolean {
  const [long, short] = a.length > b.length ? [a, b] : [b, a];
  return short.length === 15 && long.length === 18 && isId18(long) && long.slice(0, 15) === short;
}

export const ID18 = /\b[0-9A-Za-z]{18}\b/g;

export function isIdText(text: string): boolean {
  return /^[0-9A-Za-z]{15}([0-9A-Za-z]{3})?$/.test(text) && isRecordKey(text.slice(0, 15));
}

function isRecordKey(id15: string): boolean {
  return !/^([A-Z]|0{15})/.test(id15) && (id15[4] === '0' || id15[6] === '0');
}

export function idFromText(text: string): string {
  if (!isIdText(text)) throw new ApexException('System.StringException', `Invalid id: ${text}`);
  return text.length === 15 ? text + idSuffix(text) : text;
}
