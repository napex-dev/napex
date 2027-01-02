// Record Ids: the 15- and 18-character forms, their checksum and their key prefix (docs/explanation/design/data.md).
import { ApexException } from './errors.ts';
import { idValue, string, type Value } from './values.ts';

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

export const NO_ID = '0'.repeat(15);

export const ID18 = /\b[0-9A-Za-z]{18}\b/g;

export function isIdText(text: string): boolean {
  return /^[0-9A-Za-z]{15}([0-9A-Za-z]{3})?$/.test(text) && text !== NO_ID && isRecordKey(text.slice(0, 15));
}

export function idOfAnyForm(text: string): string {
  return text.length === 15 && isRecordKey(text) ? text + idSuffix(text) : text;
}

export const shortIdValue = (v: string): Value => ({ t: 'String', v, id: true, short: true });

export const fullId = (v: Value): Value => (v?.t === 'String' && v.short ? idValue(v.v) : v);

function spelledText(id: string): string {
  const short = shortId(id);
  return short === NO_ID ? short : idOfAnyForm(short);
}

export function asString(v: Value): Value {
  return v?.t === 'String' && v.id ? string(v.short ? spelledText(v.v) : v.v) : v;
}

export function spelledOut(v: Value): Value {
  if (v?.t !== 'String' || !v.short) return v;
  const text = spelledText(v.v);
  return text.length === 18 ? idValue(text) : string(text);
}

export function asFieldId(v: Value): Value {
  if (v?.t !== 'String' || !v.short) return v;
  return shortId(v.v) === NO_ID ? idValue(v.v) : idValue(spelledText(v.v));
}

function isRecordKey(id15: string): boolean {
  return !/^[A-Z]/.test(id15) && (id15[4] === '0' || id15[6] === '0');
}

export function idFromText(text: string): string {
  if (!isIdText(text)) throw new ApexException('System.StringException', `Invalid id: ${text}`);
  return text.length === 15 ? text + idSuffix(text) : text;
}

export function toId(v: Extract<Value, { t: 'String' }>): Value {
  if (v.id && !isIdText(v.v)) return v;
  const id = idFromText(v.v);
  return v.id && id === v.v ? v : idValue(id);
}

export function readAsIds(values: Iterable<Value>, emptyToo = false): void {
  for (const v of values) if (v?.t === 'String' && (emptyToo || v.v !== '')) idFromText(v.v);
}

export function validId18(text: string): string | undefined {
  if ((text.length !== 15 && text.length !== 18) || !isIdText(text)) return undefined;
  const id = idFromText(text);
  return isId18(id) ? id : undefined;
}
