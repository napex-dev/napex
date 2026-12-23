// The String class: its static and instance methods (cases strings/*).
import { ApexException, NotImplementedError, boolean, definePlugin, idSuffix, integer, javaHash, nullPointer, sobjectTypeValue, string, type NativeContext, type NativeInstanceMethod, type Value } from '@napex/plugin-api';

import { charsOf, stringOfChars } from './string-chars.ts';
import { valueOfTemporal } from './dates.ts';
import { fillFormatPattern } from './string-format.ts';
import { replaceMatches, translate } from './regex.ts';

const text = (v: Value): string => (v as { t: 'String'; v: string }).v;

const JAVA_ESCAPES: Record<string, string> = { n: '\n', t: '\t', r: '\r', f: '\f', b: '\b', '\\': '\\', "'": "'", '"': '"' };

const ECMA_ESCAPES: Record<string, string> = { "'": "\\'", '"': '\\"', '\\': '\\\\', '/': '\\/', '<': '\\x3c', '>': '\\x3e', '\b': '\\b', '\n': '\\n', '\t': '\\t', '\f': '\\f', '\r': '\\r' };

function escapeEcmaScript(s: string): string {
  return s.replace(/[\u0000-\u001f'"\\/<>\u007f-\uffff]/g, (c) => ECMA_ESCAPES[c] ?? `\\u${c.charCodeAt(0).toString(16).toUpperCase().padStart(4, '0')}`);
}

/** Java's unescapeJava: \n \t \r \f \b, \\ \' \", \uXXXX and octal \0 to \377; any other escape keeps only its character. */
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

/** An index into the String; out of range is a gap until the org's StringException is recorded. */
function index(ctx: NativeContext, self: Value, i: Value | undefined): number {
  if (i?.t !== 'Integer' || i.v < 0 || i.v > text(self).length) throw new NotImplementedError('a String index that is null or out of range', ctx.loc);
  return i.v;
}

/** A String argument; null is a gap until the org's behaviour is recorded. */
function arg(ctx: NativeContext, v: Value | undefined, method: string): string {
  if (v === null || v === undefined) throw new NotImplementedError(`String.${method} with a null argument`, ctx.loc);
  if (v.t !== 'String') throw new Error(`String.${method}: expected a String, got ${v.t}`);
  return v.v;
}

/** A String argument; null throws as the org does (case strings/003). */
function nonNull(v: Value | undefined): string {
  if (v === null || v === undefined) throw new ApexException('System.NullPointerException', 'Argument cannot be null.');
  return (v as { v: string }).v;
}

function count(ctx: NativeContext, v: Value | undefined, method: string): number {
  if (v?.t !== 'Integer') throw new NotImplementedError(`String.${method} with a null count`, ctx.loc);
  return v.v;
}

/** A Java regular expression as a JS one for matching along a text (src/regex.ts); constructs that differ are gaps. */
function regex(ctx: NativeContext, pattern: string, flags = 'g'): RegExp {
  const t = translate(ctx, pattern);
  return new RegExp(t.source, t.flags + flags);
}

/** Java's String.split: trailing empty strings dropped; a limit keeps the rest in the last part (case strings/001). */
function split(ctx: NativeContext, text: string, pattern: string, limit: number): string[] {
  // The empty text is one empty part, whatever the pattern and limit (case strings/133).
  if (text === '') return [''];
  const re = regex(ctx, pattern);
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

/** The text between the first `open` and the next `close` after it, or null (cases strings/003). */
function between(t: string, open: string, close: string): Value {
  const start = t.indexOf(open);
  if (start < 0) return null;
  const end = t.indexOf(close, start + open.length);
  return end < 0 ? null : string(t.slice(start + open.length, end));
}

const HTML_ESCAPES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };

function listOf(ctx: NativeContext, items: string[]): Value {
  const list = ctx.construct({ name: 'List', args: [{ name: 'String', args: [] }] }, []);
  for (const x of items) ctx.call(list, 'add', [string(x)]);
  return list;
}

/** Character classes for splitByCharacterType: StringUtils' Character.getType groups. */
function charType(c: string): string {
  if (/[A-Z]/.test(c)) return 'upper';
  if (/[a-z]/.test(c)) return 'lower';
  if (/[0-9]/.test(c)) return 'digit';
  if (/\s/.test(c)) return 'space';
  return `other:${c}`;
}

const s1 = (fn: (s: string) => Value): NativeInstanceMethod => ({ params: [], returns: 'Object', impl: (_, self) => fn(text(self)) });

/** String instance methods. Each one should be backed by a conformance case. */
export const stringPlugin = definePlugin({
  name: 'stdlib/string',
  register(r) {
    r.defineClass('String', {
      namespace: 'System',
      statics: {
        fromCharArray: { params: ['List<Integer>'], returns: 'String', impl: (ctx: NativeContext, [l]: Value[]) => stringOfChars(ctx, l ?? null) },
        // toString() overrides apply (objects/010).
        valueOf: { params: ['Object'], returns: 'String', impl: (ctx: NativeContext, [v]: Value[]) => {
            // A null value gives null, not 'null' (case strings/008).
            if (v === null || v === undefined) return null;
            return string(valueOfTemporal(ctx, v) ?? ctx.toString(v));
          } },
        // strings/001
        isBlank: { params: ['String'], returns: 'Boolean', impl: (_: NativeContext, [v]: Value[]) => boolean(v === null || v === undefined || /^\s*$/.test(text(v))) },
        isNotBlank: { params: ['String'], returns: 'Boolean', impl: (_: NativeContext, [v]: Value[]) => boolean(!(v === null || v === undefined || /^\s*$/.test(text(v)))) },
        isEmpty: { params: ['String'], returns: 'Boolean', impl: (_: NativeContext, [v]: Value[]) => boolean(v === null || v === undefined || text(v) === '') },
        isNotEmpty: { params: ['String'], returns: 'Boolean', impl: (_: NativeContext, [v]: Value[]) => boolean(!(v === null || v === undefined || text(v) === '')) },
        escapeSingleQuotes: { params: ['String'], returns: 'String', impl: (_: NativeContext, [v]: Value[]) => {
            if (v === null || v === undefined) throw nullPointer();
            return string(text(v).replace(/[\\']/g, '\\$&'));
          } },
        // MessageFormat: numbers of 1000 and up get grouping, which is not recorded.
        format: { params: ['String', 'List<Object>'], returns: 'String', impl: (ctx: NativeContext, [f, args]: Value[]) => {
            const items: Value[] = [];
            // A null list formats like an empty one (case strings/012).
            const it = args ? ctx.call(args, 'iterator', []) : null;
            while (it && (ctx.call(it, 'hasNext', []) as { v: boolean }).v) items.push(ctx.call(it, 'next', []));
            // An object argument is turned into text once, in order, whether or not the pattern uses it (case strings/010).
            const objects = items.map((v) => (v?.t === 'Ref' ? ctx.toString(v) : undefined));
            return string(fillFormatPattern(text(f!), (i) => {
              const v = items[i];
              if (v === undefined) return undefined;
              if (v !== null && v.t !== 'String' && v.t !== 'Boolean' && v.t !== 'Ref' && !(v.t === 'Integer' && Math.abs(v.v) < 1000)) throw new NotImplementedError(`String.format of a ${v.t} argument`, ctx.loc);
              return objects[i] ?? ctx.toString(v);
            }));
          } },
        // tests/Tst_Batch: elements as String.valueOf prints them; a null element is an empty string (case strings/008).
        join: { params: ['Object', 'String'], returns: 'String', impl: (ctx: NativeContext, [items, sep]: Value[]) => {
            if (items?.t !== 'Ref' || sep?.t !== 'String') throw new NotImplementedError('String.join with a null argument', ctx.loc);
            const parts: string[] = [];
            const it = ctx.call(items, 'iterator', []);
            while ((ctx.call(it!, 'hasNext', []) as { v: boolean }).v) {
              const item = ctx.call(it!, 'next', []);
              parts.push(item === null ? '' : ctx.toString(item));
            }
            return string(parts.join(sep.v));
          } },
      },
      instance: {
        // tests/Tst_Queueable, Tst_Schedule
        left: { params: ['Integer'], returns: 'String', impl: (ctx, self, [n]) => {
            if (n?.t !== 'Integer' || n.v < 0) throw new NotImplementedError('String.left with a count that is null or negative', ctx.loc);
            return string(text(self).slice(0, n.v));
          } },
        // An Id's methods: Ids are held as Strings (case describe/004).
        getSObjectType: { params: [], returns: 'Schema.SObjectType', impl: (ctx, self) => {
            const d = ctx.sobjectByKeyPrefix(text(self).slice(0, 3));
            if (!d) throw new NotImplementedError(`getSObjectType() of the Id ${text(self)}, whose key prefix the schema does not list`, ctx.loc);
            // An object with no Apex type of its own is a template object (case core/047; only CaseComment is recorded).
            if (d.name === 'CaseComment') {
              const id = text(self);
              throw new ApexException('System.SObjectException', `Cannot locate Apex Type for ID: ${id.length === 15 ? id + idSuffix(id) : id}`);
            }
            return sobjectTypeValue(d.name);
          } },
        to15: { params: [], returns: 'String', impl: (_, self) => string(text(self).slice(0, 15)) },
        // strings/001
        trim: { ...s1((x) => string(x.replace(/^[\x00-\x20]+|[\x00-\x20]+$/g, ''))), returns: 'String' },
        replace: { params: ['String', 'String'], returns: 'String', impl: (ctx, self, [a, b]) => string(text(self).split(arg(ctx, a, 'replace')).join(arg(ctx, b, 'replace'))) },
        replaceAll: { params: ['String', 'String'], returns: 'String', impl: (ctx, self, [a, b]) =>
            string(replaceMatches(ctx, translate(ctx, arg(ctx, a, 'replaceAll')), text(self), arg(ctx, b, 'replaceAll'), true)) },
        replaceFirst: { params: ['String', 'String'], returns: 'String', impl: (ctx, self, [a, b]) =>
            string(replaceMatches(ctx, translate(ctx, arg(ctx, a, 'replaceFirst')), text(self), arg(ctx, b, 'replaceFirst'), false)) },
        split: [
          { params: ['String'], returns: 'List<String>', impl: (ctx, self, [p]) => listOf(ctx, split(ctx, text(self), arg(ctx, p, 'split'), 0)) },
          { params: ['String', 'Integer'], returns: 'List<String>', impl: (ctx, self, [p, n]) => listOf(ctx, split(ctx, text(self), arg(ctx, p, 'split'), count(ctx, n, 'split'))) },
        ],
        contains: { params: ['String'], returns: 'Boolean', impl: (ctx, self, [x]) => boolean(text(self).includes(arg(ctx, x, 'contains'))) },
        containsIgnoreCase: { params: ['String'], returns: 'Boolean', impl: (ctx, self, [x]) => boolean(text(self).toLowerCase().includes(arg(ctx, x, 'containsIgnoreCase').toLowerCase())) },
        equalsIgnoreCase: { params: ['String'], returns: 'Boolean', impl: (_, self, [x]) => boolean(x?.t === 'String' && x.v.toLowerCase() === text(self).toLowerCase()) },
        equals: { params: ['Object'], returns: 'Boolean', impl: (_, self, [x]) => boolean(x?.t === 'String' && x.v === text(self)) },
        compareTo: { params: ['String'], returns: 'Integer', impl: (ctx, self, [x]) => {
            const [a, b] = [text(self), arg(ctx, x, 'compareTo')];
            for (let i = 0; i < Math.min(a.length, b.length); i++) if (a[i] !== b[i]) return integer(a.charCodeAt(i) - b.charCodeAt(i));
            return integer(a.length - b.length);
          } },
        hashCode: { params: [], returns: 'Integer', impl: (_, self) => integer(javaHash(text(self))) },
        toUpperCase: { params: [], returns: 'String', impl: (_, self) => string(text(self).toUpperCase()) },
        indexOf: [
          { params: ['String'], returns: 'Integer', impl: (ctx, self, [x]) => integer(text(self).indexOf(arg(ctx, x, 'indexOf'))) },
          { params: ['String', 'Integer'], returns: 'Integer', impl: (ctx, self, [x, i]) => integer(text(self).indexOf(arg(ctx, x, 'indexOf'), count(ctx, i, 'indexOf'))) },
        ],
        indexOfIgnoreCase: { params: ['String'], returns: 'Integer', impl: (ctx, self, [x]) => integer(text(self).toLowerCase().indexOf(arg(ctx, x, 'indexOfIgnoreCase').toLowerCase())) },
        lastIndexOf: [
          { params: ['String'], returns: 'Integer', impl: (_, self, [x]) => integer(text(self).lastIndexOf(nonNull(x))) },
          { params: ['String', 'Integer'], returns: 'Integer', impl: (_, self, [x, i]) => {
            const needle = nonNull(x);
            if (i?.t !== 'Integer') throw new ApexException('System.NullPointerException', 'Argument cannot be null.');
            return integer(i.v < 0 ? -1 : text(self).lastIndexOf(needle, i.v));
          } },
        ],
        endsWith: { params: ['String'], returns: 'Boolean', impl: (ctx, self, [x]) => boolean(text(self).endsWith(arg(ctx, x, 'endsWith'))) },
        endsWithIgnoreCase: { params: ['String'], returns: 'Boolean', impl: (ctx, self, [x]) => boolean(text(self).toLowerCase().endsWith(arg(ctx, x, 'endsWithIgnoreCase').toLowerCase())) },
        startsWithIgnoreCase: { params: ['String'], returns: 'Boolean', impl: (ctx, self, [x]) => boolean(text(self).toLowerCase().startsWith(arg(ctx, x, 'startsWithIgnoreCase').toLowerCase())) },
        capitalize: { params: [], returns: 'String', impl: (_, self) => string(text(self).charAt(0).toUpperCase() + text(self).slice(1)) },
        uncapitalize: { params: [], returns: 'String', impl: (_, self) => string(text(self).charAt(0).toLowerCase() + text(self).slice(1)) },
        abbreviate: { params: ['Integer'], returns: 'String', impl: (ctx, self, [n]) => {
            if (n === null) throw new ApexException('System.NullPointerException', 'Argument cannot be null.');
            const max = count(ctx, n, 'abbreviate');
            const t = text(self);
            // strings/020: an empty string answers whatever the width; any other string refuses a width under 4.
            if (max < 4 && t !== '') throw new ApexException('System.StringException', 'Minimum abbreviation width is 4');
            return string(t.length <= max ? t : `${t.slice(0, max - 3)}...`);
          } },
        removeEnd: { params: ['String'], returns: 'String', impl: (ctx, self, [x]) => {
            const [t, e] = [text(self), arg(ctx, x, 'removeEnd')];
            return string(e && t.endsWith(e) ? t.slice(0, t.length - e.length) : t);
          } },
        removeStart: { params: ['String'], returns: 'String', impl: (ctx, self, [x]) => {
            const [t, e] = [text(self), arg(ctx, x, 'removeStart')];
            return string(e && t.startsWith(e) ? t.slice(e.length) : t);
          } },
        // The IgnoreCase pair refuses a null argument (case strings/092).
        removeStartIgnoreCase: { params: ['String'], returns: 'String', impl: (_, self, [x]) => {
            const [t, e] = [text(self), nonNull(x)];
            return string(e && t.toLowerCase().startsWith(e.toLowerCase()) ? t.slice(e.length) : t);
          } },
        removeEndIgnoreCase: { params: ['String'], returns: 'String', impl: (_, self, [x]) => {
            const [t, e] = [text(self), nonNull(x)];
            return string(e && t.toLowerCase().endsWith(e.toLowerCase()) ? t.slice(0, t.length - e.length) : t);
          } },
        remove: { params: ['String'], returns: 'String', impl: (ctx, self, [x]) => string(text(self).split(arg(ctx, x, 'remove')).join('')) },
        substringBefore: { params: ['String'], returns: 'String', impl: (ctx, self, [x]) => {
            const [t, sep] = [text(self), arg(ctx, x, 'substringBefore')];
            const i = t.indexOf(sep);
            return string(i < 0 ? t : t.slice(0, i));
          } },
        substringAfter: { params: ['String'], returns: 'String', impl: (ctx, self, [x]) => {
            const [t, sep] = [text(self), arg(ctx, x, 'substringAfter')];
            const i = t.indexOf(sep);
            return string(i < 0 ? '' : t.slice(i + sep.length));
          } },
        substringBeforeLast: { params: ['String'], returns: 'String', impl: (ctx, self, [x]) => {
            const [t, sep] = [text(self), arg(ctx, x, 'substringBeforeLast')];
            const i = t.lastIndexOf(sep);
            return string(i < 0 || !sep ? t : t.slice(0, i));
          } },
        substringAfterLast: { params: ['String'], returns: 'String', impl: (ctx, self, [x]) => {
            const [t, sep] = [text(self), arg(ctx, x, 'substringAfterLast')];
            const i = t.lastIndexOf(sep);
            return string(i < 0 || !sep || i === t.length - sep.length ? '' : t.slice(i + sep.length));
          } },
        substringBetween: [
          { params: ['String'], returns: 'String', impl: (ctx, self, [x]) => between(text(self), nonNull(x), nonNull(x)) },
          { params: ['String', 'String'], returns: 'String', impl: (ctx, self, [o, c]) => between(text(self), nonNull(o), nonNull(c)) },
        ],
        leftPad: [
          { params: ['Integer'], returns: 'String', impl: (ctx, self, [n]) => string(text(self).padStart(count(ctx, n, 'leftPad'), ' ')) },
          { params: ['Integer', 'String'], returns: 'String', impl: (ctx, self, [n, p]) => string(text(self).padStart(count(ctx, n, 'leftPad'), arg(ctx, p, 'leftPad') || ' ')) },
        ],
        rightPad: [
          { params: ['Integer'], returns: 'String', impl: (ctx, self, [n]) => string(text(self).padEnd(count(ctx, n, 'rightPad'), ' ')) },
          { params: ['Integer', 'String'], returns: 'String', impl: (ctx, self, [n, p]) => string(text(self).padEnd(count(ctx, n, 'rightPad'), arg(ctx, p, 'rightPad') || ' ')) },
        ],
        right: { params: ['Integer'], returns: 'String', impl: (ctx, self, [n]) => {
            const k = count(ctx, n, 'right');
            if (k < 0) throw new NotImplementedError('String.right with a negative count', ctx.loc);
            return string(k === 0 ? '' : text(self).slice(-k));
          } },
        mid: { params: ['Integer', 'Integer'], returns: 'String', impl: (ctx, self, [a, n]) => {
            const [i, k] = [count(ctx, a, 'mid'), count(ctx, n, 'mid')];
            if (i < 0 || k < 0) throw new NotImplementedError('String.mid with a negative argument', ctx.loc);
            return string(text(self).slice(i, i + k));
          } },
        getChars: { params: [], returns: 'List<Integer>', impl: (ctx, self) => charsOf(ctx, text(self)) },
        charAt: { params: ['Integer'], returns: 'Integer', impl: (ctx, self, [i]) => {
            const k = count(ctx, i, 'charAt');
            if (k < 0 || k >= text(self).length) throw new NotImplementedError('String.charAt out of range', ctx.loc);
            return integer(text(self).charCodeAt(k));
          } },
        normalizeSpace: { params: [], returns: 'String', impl: (_, self) => string(text(self).trim().replace(/\s+/g, ' ')) },
        reverse: { params: [], returns: 'String', impl: (_, self) => string([...text(self)].reverse().join('')) },
        countMatches: { params: ['String'], returns: 'Integer', impl: (ctx, self, [x]) => {
            const sub = arg(ctx, x, 'countMatches');
            return integer(sub ? text(self).split(sub).length - 1 : 0);
          } },
        isNumeric: { params: [], returns: 'Boolean', impl: (_, self) => boolean(/^[0-9]+$/.test(text(self))) },
        isAlpha: { params: [], returns: 'Boolean', impl: (_, self) => boolean(/^[A-Za-z]+$/.test(text(self))) },
        isAlphanumeric: { params: [], returns: 'Boolean', impl: (_, self) => boolean(/^[A-Za-z0-9]+$/.test(text(self))) },
        isWhitespace: { params: [], returns: 'Boolean', impl: (_, self) => boolean(/^\s*$/.test(text(self))) },
        isAllUpperCase: { params: [], returns: 'Boolean', impl: (_, self) => boolean(/^[A-Z]+$/.test(text(self))) },
        isAllLowerCase: { params: [], returns: 'Boolean', impl: (_, self) => boolean(/^[a-z]+$/.test(text(self))) },
        containsAny: { params: ['String'], returns: 'Boolean', impl: (ctx, self, [x]) => boolean([...arg(ctx, x, 'containsAny')].some((c) => text(self).includes(c))) },
        containsNone: { params: ['String'], returns: 'Boolean', impl: (ctx, self, [x]) => boolean(![...arg(ctx, x, 'containsNone')].some((c) => text(self).includes(c))) },
        containsOnly: { params: ['String'], returns: 'Boolean', impl: (ctx, self, [x]) => boolean([...text(self)].every((c) => arg(ctx, x, 'containsOnly').includes(c))) },
        deleteWhitespace: { params: [], returns: 'String', impl: (_, self) => string(text(self).replace(/\s+/g, '')) },
        difference: { params: ['String'], returns: 'String', impl: (ctx, self, [x]) => {
            const [a, b] = [text(self), arg(ctx, x, 'difference')];
            let i = 0;
            while (i < a.length && i < b.length && a[i] === b[i]) i++;
            return string(b.slice(i));
          } },
        stripHtmlTags: { params: [], returns: 'String', impl: (_, self) => string(text(self).replace(/<[^>]*>/g, '')) },
        // strings/030: quotes, backslash and slash get a backslash, `<` and `>` a hex escape, the controls their letter, and a character above 126 `\uXXXX`.
        escapeEcmaScript: { params: [], returns: 'String', impl: (_, self) => string(escapeEcmaScript(text(self))) },
        escapeXml: { params: [], returns: 'String', impl: (_, self) => string(text(self).replace(/\r\n?/g, '\n').replace(/[&<>"']/g, (c) => c === "'" ? '&apos;' : HTML_ESCAPES[c]!)) },
        // strings/011: an unknown escape and a trailing backslash lose the backslash.
        unescapeJava: { params: [], returns: 'String', impl: (ctx, self) => string(unescapeJava(ctx, text(self))) },
        escapeHtml4: { params: [], returns: 'String', impl: (_, self) => string(text(self).replace(/[&<>"]/g, (c) => HTML_ESCAPES[c]!)) },
        unescapeHtml4: { params: [], returns: 'String', impl: (_, self) => string(text(self).replace(/&(amp|lt|gt|quot);/g, (m) => Object.entries(HTML_ESCAPES).find(([, e]) => e === m)![0])) },
        splitByCharacterType: { params: [], returns: 'List<String>', impl: (ctx, self) => {
            const parts: string[] = [];
            for (const c of text(self)) {
              const last = parts[parts.length - 1];
              if (last !== undefined && charType(last[last.length - 1]!) === charType(c)) parts[parts.length - 1] = last + c;
              else parts.push(c);
            }
            return listOf(ctx, parts);
          } },
        // tests/Tst_Batch
        substring: [
          { params: ['Integer'], returns: 'String', impl: (ctx, self, [i]) => string(text(self).slice(index(ctx, self, i))) },
          { params: ['Integer', 'Integer'], returns: 'String', impl: (ctx, self, [i, j]) => {
              const [a, b] = [index(ctx, self, i), index(ctx, self, j)];
              if (a > b) throw new NotImplementedError('String.substring with its start after its end', ctx.loc);
              return string(text(self).slice(a, b));
            } },
        ],
        // dml/001
        length: { params: [], returns: 'Integer', impl: (_, self) => integer(text(self).length) },
        // dml/026, dml/241 (a null count throws; a negative count gives '')
        repeat: [
          { params: ['Integer'], returns: 'String', impl: (_, self, [n]) => {
              if (n?.t !== 'Integer') throw new ApexException('System.NullPointerException', 'Argument cannot be null.');
              return string(text(self).repeat(Math.max(0, n.v)));
            } },
          // strings/009: the separator goes between the copies; a null separator or count throws, a negative count gives ''.
          { params: ['String', 'Integer'], returns: 'String', impl: (_, self, [sep, n]) => {
              if (sep === null || sep === undefined || n?.t !== 'Integer') throw new ApexException('System.NullPointerException', 'Argument cannot be null.');
              return string(Array<string>(Math.max(0, n.v)).fill(text(self)).join(text(sep)));
            } },
        ],
        // collections/016
        toLowerCase: { params: [], returns: 'String', impl: (_, self) => string(text(self).toLowerCase()) },
        // types/027 (case-sensitive per the docs; a case-insensitive prefix still needs a case)
        startsWith: { params: ['String'], returns: 'Boolean', impl: (ctx, self, [p]) => {
            if (p === null || p === undefined) throw new NotImplementedError('String.startsWith(null)', ctx.loc);
            return boolean(text(self).startsWith(text(p)));
          } },
      },
    });
  },
});
