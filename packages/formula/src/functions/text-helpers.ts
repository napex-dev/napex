// Text for the text functions to build: case-safe Ids, number, date and time rendering, HTML and JavaScript encoding, URL checks, and the length checks that stop a runaway result.

import { MAX_TEXT } from '../limits.ts';
import { FormulaError } from '../evaluator/errors.ts';
import { isDateOnly } from '../evaluator/coercion.ts';
import type { SfTime } from '../evaluator/context.ts';

export function caseSafeId(id: string): string {
  if (id.length === 18) return id;
  if (id.length !== 15) return id;
  const lookup = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ012345';
  let suffix = '';
  for (let block = 0; block < 3; block++) {
    let bits = 0;
    for (let i = 0; i < 5; i++) {
      const ch = id.charAt(block * 5 + i);
      if (ch >= 'A' && ch <= 'Z') bits |= 1 << i;
    }
    suffix += lookup[bits]!;
  }
  return id + suffix;
}

export function formatNumber(n: number): string {
  if (Number.isInteger(n)) return n.toString();
  // Avoid scientific notation
  const s = String(n);
  if (!s.includes('e') && !s.includes('E')) return s;
  // Handle scientific notation
  return n.toPrecision(15).replace(/\.?0+$/, '');
}

function padDate(n: number, width: number): string {
  return String(n).padStart(width, '0');
}

export function formatDateValue(d: Date): string {
  // Four digits, so years below 1000 read back through DATEVALUE and DATETIMEVALUE
  const y = padDate(d.getUTCFullYear(), 4);
  const m = padDate(d.getUTCMonth() + 1, 2);
  const day = padDate(d.getUTCDate(), 2);

  // Date-only values (not marked as DateTime and zero time parts) use short format
  if (isDateOnly(d)) {
    return `${y}-${m}-${day}`;
  }

  const h = padDate(d.getUTCHours(), 2);
  const min = padDate(d.getUTCMinutes(), 2);
  const sec = padDate(d.getUTCSeconds(), 2);
  return `${y}-${m}-${day} ${h}:${min}:${sec}Z`;
}

export function formatSfTime(t: SfTime): string {
  const totalMs = t.timeInMillis;
  const hours = Math.floor(totalMs / 3_600_000);
  const minutes = Math.floor((totalMs % 3_600_000) / 60_000);
  const seconds = Math.floor((totalMs % 60_000) / 1_000);
  const ms = totalMs % 1_000;
  return `${padDate(hours, 2)}:${padDate(minutes, 2)}:${padDate(seconds, 2)}.${padDate(ms, 3)}`;
}

export function htmlEncode(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

export function htmlUrl(url: string, allowContact: boolean = false): string {
  // A relative reference may only contain a colon after a path, query or fragment delimiter.
  const value = url.trim();
  for (const char of value) {
    const code = char.charCodeAt(0);
    if (code < 32 || code === 127) throw new FormulaError('Unexpected control character in URL');
  }
  const allowed = /^https?:\/\/[^/?#\s]/i.test(value) || (allowContact && /^(mailto|tel):/i.test(value));
  if (value.includes('\\') || value.startsWith('//') || (/^[^/?#]*:/.test(value) && !allowed)) {
    throw new FormulaError(allowContact ? 'Expected an HTTP(S), mailto, tel or relative URL' : 'Expected an HTTP(S) or relative URL');
  }
  return htmlEncode(value);
}

/**
 * Length of `text.split(oldStr).join(newStr)` without building it. Counting stops once the result
 * is past `MAX_TEXT`, so the return value is only exact up to that point.
 */
export function substitutedLength(text: string, oldStr: string, newStr: string): number {
  const growth = newStr.length - oldStr.length;
  if (growth <= 0) return text.length;
  // An empty search splits between every code unit
  if (oldStr === '') return text.length + (text.length - 1) * growth;
  let size = text.length;
  for (let pos = text.indexOf(oldStr); pos !== -1 && size <= MAX_TEXT; pos = text.indexOf(oldStr, pos + oldStr.length)) {
    size += growth;
  }
  return size;
}

export function jsEncode(text: string): string {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/'/g, "\\'")
    .replace(/\n/g, '\\n')
    .replace(/\r/g, '\\r')
    .replace(/[\u2028\u2029]/g, unicodeEscape);
}

export function unicodeEscape(ch: string): string {
  return '\\u' + ch.charCodeAt(0).toString(16).padStart(4, '0');
}

/**
 * Longest result `LPAD` / `RPAD` will build. The requested length comes straight from the formula
 * or a record field, so without a ceiling a value like `1e9` would try to allocate a gigabyte-scale
 * string and stall or kill the host process.
 */
const MAX_PAD_LENGTH = 65_536;

/**
 * Build the padding for `LPAD` / `RPAD`: `padStr` repeated and cut to exactly `needed` characters.
 * A blank pad string behaves like an omitted one (a single space) — the previous loop never made
 * progress on `''` and hung forever.
 */
export function buildPad(padStr: string, needed: number): string {
  const unit = padStr === '' ? ' ' : padStr;
  return unit.repeat(Math.ceil(needed / unit.length)).substring(0, needed);
}

export function assertPadLength(fn: string, length: number): void {
  if (length > MAX_PAD_LENGTH) {
    throw new FormulaError(`Result of function '${fn}()' is too long. Maximum length is ${MAX_PAD_LENGTH} characters`);
  }
}
