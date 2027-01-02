// The String class: its static and instance methods (cases strings/*).
import { holdsNaN, uncatchableException, ApexException, NotImplementedError, boolean, defineNativeClasses, integer, isIdText, javaHash, nullArgument, string, validId18, type NativeContext, type NativeInstanceMethod, type Value } from '@napex/apex-model';

import { charsOf, stringOfChars } from './string-chars.ts';
import { fillFormatPattern } from './string-format.ts';
import { checkCase } from '../regex/regex-case.ts';
import { replaceMatches, translate } from '../regex/regex.ts';
import { lowerCase, swapCase, upperCase } from './string-case.ts';
import { indexOfAny, indexOfAnyBut, indexOfDifference, indexOfIgnoreCase, lastIndexOfIgnoreCase, levenshteinDistance } from './string-search.ts';
import { abbreviate, charAt, codePointAt, codePointBefore, codePointCount, indexOfChar, lastIndexOfChar, mid, offsetByCodePoints, substring } from './string-index.ts';
import { escapeHtml4, unescapeHtml4, unescapeXml } from './html-entities.ts';

const text = (v: Value): string => (v as { t: 'String'; v: string }).v;

const JAVA_ESCAPES: Record<string, string> = { n: '\n', t: '\t', r: '\r', f: '\f', b: '\b', '\\': '\\', "'": "'", '"': '"' };

const ECMA_ESCAPES: Record<string, string> = { "'": "\\'", '"': '\\"', '\\': '\\\\', '/': '\\/', '<': '\\x3c', '>': '\\x3e', '\b': '\\b', '\n': '\\n', '\t': '\\t', '\f': '\\f', '\r': '\\r' };

function escapeEcmaScript(s: string): string {
  return s.replace(/[\u0000-\u001f'"\\/<>\u007f-\uffff]/g, (c) => ECMA_ESCAPES[c] ?? `\\u${c.charCodeAt(0).toString(16).toUpperCase().padStart(4, '0')}`);
}

function unescapeJava(ctx: NativeContext, s: string): string {
  let out = '';
  for (let i = 0; i < s.length; i++) {
    if (s[i] !== '\\') { out += s[i]; continue; }
    const c = s[++i];
    if (c === undefined) break;
    if (c === 'u') {
      const hex = s.slice(i + 1, i + 5);
      if (!/^[0-9a-fA-F]{4}$/.test(hex)) throw new NotImplementedError('String.unescapeJava of an invalid unicode escape', ctx.loc);
      out += String.fromCharCode(parseInt(hex, 16));
      i += 4;
    } else if (/[0-7]/.test(c)) {
      const max = c <= '3' ? 3 : 2;
      let digits = c;
      while (digits.length < max && /[0-7]/.test(s[i + 1] ?? '')) digits += s[++i];
      out += String.fromCharCode(parseInt(digits, 8));
    } else out += JAVA_ESCAPES[c] ?? c;
  }
  return out;
}

function nonNull(v: Value | undefined): string {
  if (v === null || v === undefined) throw nullArgument();
  return (v as { v: string }).v;
}

function integerArgument(v: Value | undefined): number {
  if (v?.t !== 'Integer') throw nullArgument();
  return v.v;
}

function center(t: string, size: number, pad: string): string {
  const gap = size - t.length;
  return gap <= 0 ? t : t.padStart(t.length + Math.floor(gap / 2), pad || ' ').padEnd(size, pad || ' ');
}

function regex(ctx: NativeContext, pattern: string, input: string, flags = 'g'): RegExp {
  const t = translate(ctx.loc, pattern);
  checkCase(ctx.loc, t, input);
  return new RegExp(t.source, t.flags + flags);
}

function split(ctx: NativeContext, text: string, pattern: string, limit: number): string[] {
  if (text === '') return [''];
  const re = regex(ctx, pattern, text);
  const parts: string[] = [];
  let last = 0;
  for (const m of text.matchAll(re)) {
    if (limit > 0 && parts.length === limit - 1) break;
    if (m[0] === '' && (m.index === 0 || m.index === text.length)) continue;
    if (m[0] === '' && m.index === last && m.index === 0) continue;
    parts.push(text.slice(last, m.index));
    last = m.index! + m[0].length;
  }
  parts.push(text.slice(last));
  if (parts.length && parts[0] === '' && last === 0 && parts.length === 1) return [''];
  if (limit === 0) while (parts.length && parts[parts.length - 1] === '') parts.pop();
  return parts;
}

function between(t: string, open: string, close: string): Value {
  const start = t.indexOf(open);
  if (start < 0) return null;
  const end = t.indexOf(close, start + open.length);
  return end < 0 ? null : string(t.slice(start + open.length, end));
}

const XML_ESCAPES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' };

const JAVA_SPACE = String.raw`\t-\r\x1c-\x20\u1680\u2000-\u2006\u2008-\u200a\u2028\u2029\u205f\u3000`;
const BLANK = new RegExp(`^[${JAVA_SPACE}]*$`);
const SPACES = new RegExp(`[${JAVA_SPACE}]+`, 'g');

const normalizeSpace = (s: string): string => s.replace(SPACES, ' ').replace(/\xa0/g, ' ').replace(/^[\0- ]+|[\0- ]+$/g, '');

const listOf = (ctx: NativeContext, items: string[]): Value => ctx.listOf('String', items.map(string));

function charType(c: string): string {
  if (/[A-Z]/.test(c)) return 'upper';
  if (/[a-z]/.test(c)) return 'lower';
  if (/[0-9]/.test(c)) return 'digit';
  if (/\s/.test(c)) return 'space';
  return `other:${c}`;
}

const s1 = (fn: (s: string) => Value): NativeInstanceMethod => ({ params: [], returns: 'Object', impl: (_, self) => fn(text(self)) });

export const stringClasses = defineNativeClasses({
  name: 'apex-values/string',
  register(r) {
    r.defineClass('String', {
      namespace: 'System',
      statics: {
        fromCharArray: { params: ['List<Integer>'], returns: 'String', impl: (ctx: NativeContext, [l]: Value[]) => stringOfChars(ctx, l ?? null) },
        valueOf: [
          { params: ['Decimal'], returns: 'String', impl: (ctx: NativeContext, [v]: Value[]) => {
              if (holdsNaN(v ?? null)) throw uncatchableException('System.UnexpectedException', 'Illegal arguments');
              return v === null || v === undefined ? null : string(ctx.toString(v));
            } },
          { params: ['Object'], returns: 'String', impl: (ctx: NativeContext, [v]: Value[]) => (v === null || v === undefined ? null : string(ctx.toString(v))) },
        ],
        valueOfGmt: { params: ['Datetime'], returns: 'String', impl: (ctx: NativeContext, [v]: Value[]) => (v === null || v === undefined ? null : string(ctx.toString(v))) },
        isBlank: { params: ['String'], returns: 'Boolean', impl: (_: NativeContext, [v]: Value[]) => boolean(v === null || v === undefined || BLANK.test(text(v))) },
        isNotBlank: { params: ['String'], returns: 'Boolean', impl: (_: NativeContext, [v]: Value[]) => boolean(!(v === null || v === undefined || BLANK.test(text(v)))) },
        isEmpty: { params: ['String'], returns: 'Boolean', impl: (_: NativeContext, [v]: Value[]) => boolean(v === null || v === undefined || text(v) === '') },
        isNotEmpty: { params: ['String'], returns: 'Boolean', impl: (_: NativeContext, [v]: Value[]) => boolean(!(v === null || v === undefined || text(v) === '')) },
        escapeSingleQuotes: { params: ['String'], returns: 'String', impl: (_: NativeContext, [v]: Value[]) => string(nonNull(v).replace(/[\\']/g, '\\$&')) },
        format: { params: ['String', 'List<Object>'], returns: 'String', impl: (ctx: NativeContext, [f, args]: Value[]) => {
            const pattern = nonNull(f);
            const items: Value[] = [];
            const it = args ? ctx.call(args, 'iterator', []) : null;
            while (it && (ctx.call(it, 'hasNext', []) as { v: boolean }).v) items.push(ctx.call(it, 'next', []));
            return string(fillFormatPattern(pattern, items.map((v) => (v === null ? 'null' : ctx.toString(v))), ctx.loc));
          } },
        join: { params: ['System.Iterable', 'String'], returns: 'String', impl: (ctx: NativeContext, [items, sep]: Value[]) => {
            if (items?.t !== 'Ref') throw new NotImplementedError('String.join of a null list', ctx.loc);
            const separator = nonNull(sep);
            const parts: string[] = [];
            const it = ctx.call(items, 'iterator', []);
            while ((ctx.call(it!, 'hasNext', []) as { v: boolean }).v) {
              const item = ctx.call(it!, 'next', []);
              parts.push(item === null ? '' : ctx.toString(item));
            }
            return string(parts.join(separator));
          } },
      },
      instance: {
        left: { params: ['Integer'], returns: 'String', impl: (_, self, [n]) => string(text(self).slice(0, Math.max(integerArgument(n), 0))) },
        to15: { params: [], returns: 'String', impl: (_, self) => string(text(self).slice(0, 15)) },
        trim: { ...s1((x) => string(x.replace(/^[\x00-\x20]+|[\x00-\x20]+$/g, ''))), returns: 'String' },
        replace: { params: ['String', 'String'], returns: 'String', impl: (_, self, [a, b]) => string(text(self).split(nonNull(a)).join(nonNull(b))) },
        replaceAll: { params: ['String', 'String'], returns: 'String', impl: (ctx, self, [a, b]) =>
            string(replaceMatches(ctx.loc, translate(ctx.loc, nonNull(a)), text(self), nonNull(b), true)) },
        replaceFirst: { params: ['String', 'String'], returns: 'String', impl: (ctx, self, [a, b]) =>
            string(replaceMatches(ctx.loc, translate(ctx.loc, nonNull(a)), text(self), nonNull(b), false)) },
        split: [
          { params: ['String'], returns: 'List<String>', impl: (ctx, self, [p]) => listOf(ctx, split(ctx, text(self), nonNull(p), 0)) },
          { params: ['String', 'Integer'], returns: 'List<String>', impl: (ctx, self, [p, n]) => listOf(ctx, split(ctx, text(self), nonNull(p), integerArgument(n))) },
        ],
        contains: { params: ['String'], returns: 'Boolean', impl: (_, self, [x]) => boolean(text(self).includes(nonNull(x))) },
        containsIgnoreCase: { params: ['String'], returns: 'Boolean', impl: (_, self, [x]) => boolean(text(self).toLowerCase().includes(nonNull(x).toLowerCase())) },
        equalsIgnoreCase: { params: ['String'], returns: 'Boolean', impl: (_, self, [x]) => boolean(x?.t === 'String' && x.v.toLowerCase() === text(self).toLowerCase()) },
        equals: { params: ['Object'], returns: 'Boolean', impl: (_, self, [x]) => boolean(x?.t === 'String' && (x.id ? validId18(text(self)) === x.v || (x.v === text(self) && isIdText(x.v)) : x.v === text(self))) },
        compareTo: { params: ['String'], returns: 'Integer', impl: (ctx, self, [x]) => {
            const [a, b] = [text(self), nonNull(x)];
            for (let i = 0; i < Math.min(a.length, b.length); i++) if (a[i] !== b[i]) return integer(a.charCodeAt(i) - b.charCodeAt(i));
            return integer(a.length - b.length);
          } },
        hashCode: { params: [], returns: 'Integer', impl: (_, self) => integer(javaHash(text(self))) },
        toUpperCase: [
          { params: [], returns: 'String', impl: (_, self) => string(upperCase(text(self))) },
          { params: ['String'], returns: 'String', impl: (_, self, [locale]) => string(upperCase(text(self), nonNull(locale))) },
        ],
        indexOf: [
          { params: ['String'], returns: 'Integer', impl: (_, self, [x]) => integer(text(self).indexOf(nonNull(x))) },
          { params: ['String', 'Integer'], returns: 'Integer', impl: (_, self, [x, i]) => integer(text(self).indexOf(nonNull(x), integerArgument(i))) },
        ],
        indexOfIgnoreCase: [
          { params: ['String'], returns: 'Integer', impl: (_, self, [x]) => integer(indexOfIgnoreCase(text(self), nonNull(x), 0)) },
          { params: ['String', 'Integer'], returns: 'Integer', impl: (_, self, [x, i]) => integer(indexOfIgnoreCase(text(self), nonNull(x), integerArgument(i))) },
        ],
        lastIndexOfIgnoreCase: [
          { params: ['String'], returns: 'Integer', impl: (_, self, [x]) => integer(lastIndexOfIgnoreCase(text(self), nonNull(x), text(self).length)) },
          { params: ['String', 'Integer'], returns: 'Integer', impl: (_, self, [x, i]) => integer(lastIndexOfIgnoreCase(text(self), nonNull(x), integerArgument(i))) },
        ],
        lastIndexOf: [
          { params: ['String'], returns: 'Integer', impl: (_, self, [x]) => integer(text(self).lastIndexOf(nonNull(x))) },
          { params: ['String', 'Integer'], returns: 'Integer', impl: (_, self, [x, i]) => {
            const needle = nonNull(x);
            if (i?.t !== 'Integer') throw nullArgument();
            return integer(i.v < 0 ? -1 : text(self).lastIndexOf(needle, i.v));
          } },
        ],
        endsWith: { params: ['String'], returns: 'Boolean', impl: (_, self, [x]) => boolean(text(self).endsWith(nonNull(x))) },
        endsWithIgnoreCase: { params: ['String'], returns: 'Boolean', impl: (_, self, [x]) => boolean(text(self).toLowerCase().endsWith(nonNull(x).toLowerCase())) },
        startsWithIgnoreCase: { params: ['String'], returns: 'Boolean', impl: (_, self, [x]) => boolean(text(self).toLowerCase().startsWith(nonNull(x).toLowerCase())) },
        capitalize: { params: [], returns: 'String', impl: (_, self) => string(text(self).charAt(0).toUpperCase() + text(self).slice(1)) },
        uncapitalize: { params: [], returns: 'String', impl: (_, self) => string(text(self).charAt(0).toLowerCase() + text(self).slice(1)) },
        abbreviate: [
          { params: ['Integer'], returns: 'String', impl: (_, self, [width]) => string(abbreviate(text(self), integerArgument(width))) },
          { params: ['Integer', 'Integer'], returns: 'String', impl: (_, self, [width, offset]) => string(abbreviate(text(self), integerArgument(width), integerArgument(offset))) },
        ],
        removeEnd: { params: ['String'], returns: 'String', impl: (ctx, self, [x]) => {
            const [t, e] = [text(self), nonNull(x)];
            return string(e && t.endsWith(e) ? t.slice(0, t.length - e.length) : t);
          } },
        removeStart: { params: ['String'], returns: 'String', impl: (ctx, self, [x]) => {
            const [t, e] = [text(self), nonNull(x)];
            return string(e && t.startsWith(e) ? t.slice(e.length) : t);
          } },
        removeStartIgnoreCase: { params: ['String'], returns: 'String', impl: (_, self, [x]) => {
            const [t, e] = [text(self), nonNull(x)];
            return string(e && t.toLowerCase().startsWith(e.toLowerCase()) ? t.slice(e.length) : t);
          } },
        removeEndIgnoreCase: { params: ['String'], returns: 'String', impl: (_, self, [x]) => {
            const [t, e] = [text(self), nonNull(x)];
            return string(e && t.toLowerCase().endsWith(e.toLowerCase()) ? t.slice(0, t.length - e.length) : t);
          } },
        remove: { params: ['String'], returns: 'String', impl: (_, self, [x]) => string(text(self).split(nonNull(x)).join('')) },
        substringBefore: { params: ['String'], returns: 'String', impl: (ctx, self, [x]) => {
            const [t, sep] = [text(self), nonNull(x)];
            const i = t.indexOf(sep);
            return string(i < 0 ? t : t.slice(0, i));
          } },
        substringAfter: { params: ['String'], returns: 'String', impl: (ctx, self, [x]) => {
            const [t, sep] = [text(self), nonNull(x)];
            const i = t.indexOf(sep);
            return string(i < 0 ? '' : t.slice(i + sep.length));
          } },
        substringBeforeLast: { params: ['String'], returns: 'String', impl: (ctx, self, [x]) => {
            const [t, sep] = [text(self), nonNull(x)];
            const i = t.lastIndexOf(sep);
            return string(i < 0 || !sep ? t : t.slice(0, i));
          } },
        substringAfterLast: { params: ['String'], returns: 'String', impl: (ctx, self, [x]) => {
            const [t, sep] = [text(self), nonNull(x)];
            const i = t.lastIndexOf(sep);
            return string(i < 0 || !sep || i === t.length - sep.length ? '' : t.slice(i + sep.length));
          } },
        substringBetween: [
          { params: ['String'], returns: 'String', impl: (_, self, [x]) => between(text(self), nonNull(x), nonNull(x)) },
          { params: ['String', 'String'], returns: 'String', impl: (_, self, [o, c]) => between(text(self), nonNull(o), nonNull(c)) },
        ],
        leftPad: [
          { params: ['Integer'], returns: 'String', impl: (_, self, [n]) => string(text(self).padStart(integerArgument(n), ' ')) },
          { params: ['Integer', 'String'], returns: 'String', impl: (_, self, [n, p]) => string(text(self).padStart(integerArgument(n), nonNull(p) || ' ')) },
        ],
        rightPad: [
          { params: ['Integer'], returns: 'String', impl: (_, self, [n]) => string(text(self).padEnd(integerArgument(n), ' ')) },
          { params: ['Integer', 'String'], returns: 'String', impl: (_, self, [n, p]) => string(text(self).padEnd(integerArgument(n), nonNull(p) || ' ')) },
        ],
        right: { params: ['Integer'], returns: 'String', impl: (_, self, [n]) => {
            const k = integerArgument(n);
            return string(k <= 0 ? '' : text(self).slice(-k));
          } },
        mid: { params: ['Integer', 'Integer'], returns: 'String', impl: (_, self, [i, n]) => string(mid(text(self), integerArgument(i), integerArgument(n))) },
        getChars: { params: [], returns: 'List<Integer>', impl: (ctx, self) => charsOf(ctx, text(self)) },
        charAt: { params: ['Integer'], returns: 'Integer', impl: (_, self, [i]) => integer(charAt(text(self), integerArgument(i))) },
        codePointAt: { params: ['Integer'], returns: 'Integer', impl: (_, self, [i]) => integer(codePointAt(text(self), integerArgument(i))) },
        codePointBefore: { params: ['Integer'], returns: 'Integer', impl: (_, self, [i]) => integer(codePointBefore(text(self), integerArgument(i))) },
        codePointCount: { params: ['Integer', 'Integer'], returns: 'Integer', impl: (_, self, [i, j]) => integer(codePointCount(text(self), integerArgument(i), integerArgument(j))) },
        offsetByCodePoints: { params: ['Integer', 'Integer'], returns: 'Integer', impl: (ctx, self, [i, n]) => integer(offsetByCodePoints(ctx.loc, text(self), integerArgument(i), integerArgument(n))) },
        indexOfChar: [
          { params: ['Integer'], returns: 'Integer', impl: (ctx, self, [c]) => integer(indexOfChar(ctx.loc, text(self), integerArgument(c))) },
          { params: ['Integer', 'Integer'], returns: 'Integer', impl: (ctx, self, [c, i]) => integer(indexOfChar(ctx.loc, text(self), integerArgument(c), integerArgument(i))) },
        ],
        lastIndexOfChar: [
          { params: ['Integer'], returns: 'Integer', impl: (ctx, self, [c]) => integer(lastIndexOfChar(ctx.loc, text(self), integerArgument(c))) },
          { params: ['Integer', 'Integer'], returns: 'Integer', impl: (ctx, self, [c, i]) => integer(lastIndexOfChar(ctx.loc, text(self), integerArgument(c), integerArgument(i))) },
        ],
        normalizeSpace: { params: [], returns: 'String', impl: (_, self) => string(normalizeSpace(text(self))) },
        reverse: { params: [], returns: 'String', impl: (_, self) => string([...text(self)].reverse().join('')) },
        countMatches: { params: ['String'], returns: 'Integer', impl: (ctx, self, [x]) => {
            const sub = nonNull(x);
            return integer(sub ? text(self).split(sub).length - 1 : 0);
          } },
        isNumeric: { params: [], returns: 'Boolean', impl: (_, self) => boolean(/^\p{Nd}+$/u.test(text(self))) },
        isAlpha: { params: [], returns: 'Boolean', impl: (_, self) => boolean(/^\p{L}+$/u.test(text(self))) },
        isAlphanumeric: { params: [], returns: 'Boolean', impl: (_, self) => boolean(/^[\p{L}\p{Nd}]+$/u.test(text(self))) },
        isWhitespace: { params: [], returns: 'Boolean', impl: (_, self) => boolean(BLANK.test(text(self))) },
        isAllUpperCase: { params: [], returns: 'Boolean', impl: (_, self) => boolean(/^\p{Uppercase}+$/u.test(text(self))) },
        isAllLowerCase: { params: [], returns: 'Boolean', impl: (_, self) => boolean(/^\p{Lowercase}+$/u.test(text(self))) },
        containsAny: { params: ['String'], returns: 'Boolean', impl: (_, self, [x]) => boolean([...nonNull(x)].some((c) => text(self).includes(c))) },
        containsNone: { params: ['String'], returns: 'Boolean', impl: (_, self, [x]) => boolean(![...nonNull(x)].some((c) => text(self).includes(c))) },
        containsOnly: { params: ['String'], returns: 'Boolean', impl: (_, self, [x]) => {
            const allowed = nonNull(x);
            return boolean([...text(self)].every((c) => allowed.includes(c)));
          } },
        deleteWhitespace: { params: [], returns: 'String', impl: (_, self) => string(text(self).replace(SPACES, '')) },
        difference: { params: ['String'], returns: 'String', impl: (ctx, self, [x]) => {
            const [a, b] = [text(self), nonNull(x)];
            let i = 0;
            while (i < a.length && i < b.length && a[i] === b[i]) i++;
            return string(b.slice(i));
          } },
        stripHtmlTags: { params: [], returns: 'String', impl: (_, self) => string(text(self).replace(/<[^>]*>/g, '')) },
        escapeEcmaScript: { params: [], returns: 'String', impl: (_, self) => string(escapeEcmaScript(text(self))) },
        escapeXml: { params: [], returns: 'String', impl: (_, self) => string(text(self).replace(/\r\n?/g, '\n').replace(/[&<>"']/g, (c) => XML_ESCAPES[c]!)) },
        unescapeXml: { params: [], returns: 'String', impl: (_, self) => string(unescapeXml(text(self))) },
        unescapeJava: { params: [], returns: 'String', impl: (ctx, self) => string(unescapeJava(ctx, text(self))) },
        escapeHtml4: { params: [], returns: 'String', impl: (_, self) => string(escapeHtml4(text(self))) },
        unescapeHtml4: { params: [], returns: 'String', impl: (_, self) => string(unescapeHtml4(text(self))) },
        splitByCharacterType: { params: [], returns: 'List<String>', impl: (ctx, self) => {
            const parts: string[] = [];
            for (const c of text(self)) {
              const last = parts[parts.length - 1];
              if (last !== undefined && charType(last[last.length - 1]!) === charType(c)) parts[parts.length - 1] = last + c;
              else parts.push(c);
            }
            return listOf(ctx, parts);
          } },
        substring: [
          { params: ['Integer'], returns: 'String', impl: (_, self, [i]) => string(substring(text(self), integerArgument(i))) },
          { params: ['Integer', 'Integer'], returns: 'String', impl: (_, self, [i, j]) => string(substring(text(self), integerArgument(i), integerArgument(j))) },
        ],
        length: { params: [], returns: 'Integer', impl: (_, self) => integer(text(self).length) },
        repeat: [
          { params: ['Integer'], returns: 'String', impl: (_, self, [n]) => {
              if (n?.t !== 'Integer') throw nullArgument();
              return string(text(self).repeat(Math.max(0, n.v)));
            } },
          { params: ['String', 'Integer'], returns: 'String', impl: (_, self, [sep, n]) => {
              if (sep === null || sep === undefined || n?.t !== 'Integer') throw nullArgument();
              return string(Array<string>(Math.max(0, n.v)).fill(text(self)).join(text(sep)));
            } },
        ],
        toLowerCase: [
          { params: [], returns: 'String', impl: (_, self) => string(lowerCase(text(self))) },
          { params: ['String'], returns: 'String', impl: (_, self, [locale]) => string(lowerCase(text(self), nonNull(locale))) },
        ],
        swapCase: { params: [], returns: 'String', impl: (_, self) => string(swapCase(text(self))) },
        isAsciiPrintable: { params: [], returns: 'Boolean', impl: (_, self) => boolean(/^[ -~]*$/.test(text(self))) },
        indexOfAny: { params: ['String'], returns: 'Integer', impl: (_, self, [x]) => integer(indexOfAny(text(self), nonNull(x))) },
        indexOfAnyBut: { params: ['String'], returns: 'Integer', impl: (_, self, [x]) => integer(indexOfAnyBut(text(self), nonNull(x))) },
        indexOfDifference: { params: ['String'], returns: 'Integer', impl: (_, self, [x]) => integer(indexOfDifference(text(self), nonNull(x))) },
        getLevenshteinDistance: [
          { params: ['String'], returns: 'Integer', impl: (_, self, [x]) => integer(levenshteinDistance(text(self), nonNull(x))) },
          { params: ['String', 'Integer'], returns: 'Integer', impl: (_, self, [x, n]) => {
              const [other, threshold] = [nonNull(x), integerArgument(n)];
              if (threshold < 0) throw new ApexException('System.StringException', 'Threshold must not be negative');
              const distance = levenshteinDistance(text(self), other);
              return integer(distance > threshold ? -1 : distance);
            } },
        ],
        center: [
          { params: ['Integer'], returns: 'String', impl: (_, self, [n]) => string(center(text(self), integerArgument(n), ' ')) },
          { params: ['Integer', 'String'], returns: 'String', impl: (_, self, [n, p]) => string(center(text(self), integerArgument(n), nonNull(p))) },
        ],
        startsWith: { params: ['String'], returns: 'Boolean', impl: (_, self, [p]) => boolean(text(self).startsWith(nonNull(p))) },
      },
    });
  },
});
