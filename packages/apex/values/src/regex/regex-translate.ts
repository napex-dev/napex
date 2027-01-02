// Java regular expression to JS translation (cases regex/*): a Java pattern becomes JS source, flags and a capture-group map.
import { type SourceLoc } from '@napex/apex-model';
import { mayReferUnset } from './regex-backrefs.ts';
import { otherCases } from './regex-case.ts';
import { HSPACE, TERMINATORS, VSPACE, WS, gap, invalid, lit, property } from './regex-syntax.ts';
import type { Scope, Translated } from './regex-types.ts';

export type { Translated };

class NeedClassSets extends Error {}

const isSurrogate = (code: number): boolean => code >= 0xd800 && code <= 0xdfff;
const holdsAstral = (from: number, to: number): boolean => to > 0xffff || (from <= 0xdfff && to >= 0xd800);
const endsInSurrogate = (source: string): boolean => isSurrogate(source.charCodeAt(source.length - 1));

const CASED = [
  ['Lu', 'Ll', 'Lt'],
  ['Lowercase', 'Uppercase'],
];

export const BEGIN = '(?<![\\s\\S])';
export const END = '(?![\\s\\S])';
export const LAST_MATCH = '(?:(?:))';
export const AT_END = `(?=(?:\\r\\n|(?<!\\r)\\n|[\\r\\u0085\\u2028\\u2029])?${END})`;
export const LINE_END = `(?=(?<!\\r)\\n|[\\r\\u0085\\u2028\\u2029]|${END})`;
export const LINE_START = `(?!${END})(?:${BEGIN}|(?<=[\\n\\u0085\\u2028\\u2029])|(?<=\\r)(?!\\n))`;
export const TERMINATOR_SET = new RegExp(`^[${TERMINATORS}]$`);

export function translate(loc: SourceLoc | undefined, pattern: string): Translated {
  try {
    return run(loc, pattern, false);
  } catch (e) {
    if (e instanceof NeedClassSets) return run(loc, pattern, true);
    throw e;
  }
}

function run(loc: SourceLoc | undefined, pattern: string, sets: boolean): Translated {
  let i = 0;
  let out = '';
  let needUnicode = false;
  let anyCase = false;
  let splitsPairs = false;
  let asciiRefs = false;
  let unicodeRefs = false;
  let hasAnchors = false;
  let hasLook = false;
  let usesDollar = false;
  let looseCaptures = false;
  let usesLastMatch = false;
  let helpers = 0;
  const names: string[] = [];
  const root: Scope = { s: false, m: false, x: false, i: false, u: false, closer: '', start: 0, capStart: 0, risky: false };
  const stack: Scope[] = [root];
  const top = () => stack[stack.length - 1]!;
  let atomStart = -1;
  type Quant = 'greedy' | 'lazy' | 'possessive' | null;
  let quant = null as Quant;
  let lastGroup = { start: -1, capturing: false };

  const render = (code: number): string => (code <= 0x7e ? lit(String.fromCharCode(code)) : String.fromCodePoint(code));
  const othersOf = (code: number): number[] => (top().i ? otherCases(loc, pattern, code, top().u) : []);
  const literal = (code: number): string => {
    const others = othersOf(code);
    return others.length === 0 ? render(code) : `[${[code, ...others].map(render).join('')}]`;
  };
  const otherCasesOfRange = (from: number, to: number): string => {
    const found: number[] = [];
    const last = top().u ? to : Math.min(to, 0x7a);
    for (let code = from; code <= last; code++) found.push(...othersOf(code).filter((other) => other < from || other > to));
    found.sort((a, b) => a - b);
    let out = '';
    for (let first = 0, last = 0; first < found.length; first = ++last) {
      while (found[last + 1]! <= found[last]! + 1) last++;
      out += found[last] === found[first] ? render(found[first]!) : `${render(found[first]!)}-${render(found[last]!)}`;
    }
    return out;
  };
  const backreference = (name: string): string => {
    if (!top().i) return `\\k<${name}>`;
    if (top().u) unicodeRefs = true;
    else asciiRefs = true;
    return `(?i:\\k<${name}>)`;
  };

  const escape = (inClass: boolean): string | number[] => {
    const c = pattern[i + 1];
    if (c === undefined) throw invalid(pattern, 'Unescaped trailing backslash', pattern.length);
    i += 2;
    if ('WDSHVP'.includes(c)) splitsPairs = true;
    switch (c) {
      case 'd': case 'D': case 'w': case 'W':
        return `\\${c}`;
      case 't': return [9];
      case 'n': return [10];
      case 'f': return [12];
      case 'r': return [13];
      case 's':
        return inClass ? WS : `[${WS}]`;
      case 'S':
        if (inClass && !sets) throw new NeedClassSets();
        return `[^${WS}]`;
      case 'h': case 'v': {
        const body = c === 'h' ? HSPACE : VSPACE;
        return inClass ? body : `[${body}]`;
      }
      case 'H': case 'V':
        if (inClass && !sets) throw new NeedClassSets();
        return `[^${c === 'H' ? HSPACE : VSPACE}]`;
      case 'R':
        if (inClass) throw gap(loc, pattern, '\\R in a class');
        return `(?:\\r\\n|[${VSPACE}])`;
      case 'b': case 'B':
        if (inClass) throw gap(loc, pattern, `\\${c} in a class`);
        hasLook = true;
        return `\\${c}`;
      case 'G':
        usesLastMatch = true;
        return LAST_MATCH;
      case 'A': case 'z': case 'Z':
        hasAnchors = true;
        return c === 'A' ? BEGIN : c === 'z' ? END : AT_END;
      case 'e': return [0x1b];
      case 'a': return [7];
      case 'c': {
        const ch = pattern[i++];
        if (ch === undefined) throw invalid(pattern, 'Illegal control escape sequence', i);
        return [ch.charCodeAt(0) ^ 64];
      }
      case '0': {
        const m = /^([0-3][0-7]{2}|[0-7]{1,2})/.exec(pattern.slice(i));
        if (!m) throw invalid(pattern, 'Illegal octal escape sequence', i);
        i += m[0].length;
        return [parseInt(m[0], 8)];
      }
      case 'x': {
        const braces = /^\{([0-9A-Fa-f]{1,6})\}/.exec(pattern.slice(i));
        if (braces) {
          i += braces[0].length;
          const code = parseInt(braces[1]!, 16);
          if (code > 0xffff) throw gap(loc, pattern, '\\x{} above U+FFFF');
          return [code];
        }
        if (/^[0-9A-Fa-f]{2}/.test(pattern.slice(i))) {
          i += 2;
          return [parseInt(pattern.slice(i - 2, i), 16)];
        }
        throw gap(loc, pattern, '\\x');
      }
      case 'u':
        if (/^[0-9A-Fa-f]{4}/.test(pattern.slice(i))) {
          i += 4;
          return [parseInt(pattern.slice(i - 4, i), 16)];
        }
        throw gap(loc, pattern, '\\u');
      case 'p': case 'P': {
        const m = /^\{(\w+)\}/.exec(pattern.slice(i));
        if (!m) throw gap(loc, pattern, `\\${c}`);
        i += m[0].length;
        const prop = property(m[1]!);
        if (!prop) throw gap(loc, pattern, `\\${c}{${m[1]}}`);
        const negated = c === 'P';
        if ('unicode' in prop) {
          needUnicode = true;
          const cased = top().i ? CASED.find((group) => group.includes(prop.unicode)) : undefined;
          if (!cased) return `\\${c}{${prop.unicode}}`;
          const union = [...new Set([...cased, 'Lt'])].map((name) => `\\p{${name}}`).join('');
          if (!negated) return inClass ? union : `[${union}]`;
          if (inClass && !sets) throw new NeedClassSets();
          return `[^${union}]`;
        }
        const posix = top().i && (m[1] === 'Lower' || m[1] === 'Upper') ? property('Alpha')! : prop;
        const body = (posix as { posix: string }).posix;
        if (negated) {
          if (inClass) throw gap(loc, pattern, '\\P in a class');
          return `[^${body}]`;
        }
        return inClass ? body : `[${body}]`;
      }
      case 'Q': {
        const end = pattern.indexOf('\\E', i);
        const text = end < 0 ? pattern.slice(i) : pattern.slice(i, end);
        i = end < 0 ? pattern.length : end + 2;
        return [...text].map((ch) => ch.codePointAt(0)!);
      }
      case 'k': {
        const m = /^<(\w+)>/.exec(pattern.slice(i));
        if (!m || inClass) throw gap(loc, pattern, '\\k');
        i += m[0].length;
        return backreference(m[1]!);
      }
      default: {
        if (/[1-9]/.test(c) && !inClass) {
          let n = Number(c);
          while (/\d/.test(pattern[i] ?? '') && n * 10 + Number(pattern[i]) <= names.length) n = n * 10 + Number(pattern[i++]);
          if (n > names.length && stack.length === 1) return '(?!)';
          return backreference(names[n - 1] ?? `_g${n}`);
        }
        if (/[0-9A-Za-z]/.test(c)) throw gap(loc, pattern, `\\${c}`);
        return [c.codePointAt(0)!];
      }
    }
  };

  const charClass = (): string => {
    i++;
    const negated = pattern[i] === '^';
    if (negated) i++;
    splitsPairs ||= negated;
    const parts = [''];
    let folded = '';
    let previous: number | undefined;
    let rangeFrom: number | undefined;
    const add = (code: number) => {
      splitsPairs ||= holdsAstral(rangeFrom ?? code, code);
      parts[parts.length - 1] += render(code);
      folded += rangeFrom === undefined ? othersOf(code).map(render).join('') : otherCasesOfRange(rangeFrom, code);
      previous = rangeFrom === undefined ? code : undefined;
      rangeFrom = undefined;
    };
    const closePart = () => {
      parts[parts.length - 1] += folded;
      folded = '';
      previous = undefined;
    };
    let first = true;
    for (;;) {
      const c = pattern[i];
      const body = parts[parts.length - 1]!;
      if (c === undefined) throw invalid(pattern, 'Unclosed character class', pattern.length - 1);
      if (c === ']' && !first) {
        i++;
        closePart();
        const inner = parts.length === 1 ? parts[0]! : parts.map((p) => `[${p}]`).join('&&');
        return `[${negated ? '^' : ''}${inner}]`;
      }
      first = false;
      if (c === '[') {
        if (!sets) throw new NeedClassSets();
        parts[parts.length - 1] += charClass();
        previous = undefined;
      } else if (c === '&' && pattern[i + 1] === '&') {
        if (!sets) throw new NeedClassSets();
        closePart();
        parts.push('');
        i += 2;
        first = true;
      } else if (c === '\\') {
        const escaped = escape(true);
        if (typeof escaped === 'string') {
          parts[parts.length - 1] += escaped;
          previous = undefined;
        } else escaped.forEach(add);
      } else if (c === '-' && pattern[i + 1] !== ']' && body !== '' && pattern[i + 1] !== '[') {
        parts[parts.length - 1] += '-';
        rangeFrom = previous;
        i++;
      } else {
        const code = pattern.codePointAt(i)!;
        i += String.fromCodePoint(code).length;
        add(code);
      }
    }
  };

  const applyFlags = (scope: Scope, on: string, off: string) => {
    for (const [letters, value] of [[on, true], [off, false]] as const) {
      for (const f of letters) {
        if (f === 'i' || f === 's' || f === 'm' || f === 'x' || f === 'u') scope[f] = value;
        else throw gap(loc, pattern, `the flag ${f}`);
        anyCase ||= f === 'i' && value;
      }
    }
  };

  const pushScope = (opener: string, closer: string, flags: Partial<Scope> = {}) => {
    const { s, m, x, i: anyCase, u } = top();
    stack.push({ s, m, x, i: anyCase, u, ...flags, closer, start: out.length, capStart: names.length, risky: false });
    out += opener;
    atomStart = -1;
  };

  const popScope = () => {
    const scope = stack.pop()!;
    out += scope.closer;
    atomStart = scope.start;
    lastGroup = { start: scope.start, capturing: names.length > scope.capStart && scope.risky };
    if (scope.risky) top().risky = true;
  };

  while (i < pattern.length) {
    const c = pattern[i]!;
    const scope = top();
    if (scope.x && /\s/.test(c)) {
      i++;
      continue;
    }
    if (scope.x && c === '#') {
      while (i < pattern.length && !/[\n\r\u0085\u2028\u2029]/.test(pattern[i]!)) i++;
      continue;
    }
    const wasQuant: Quant = quant;
    quant = null;
    switch (c) {
      case '\\': {
        const start = out.length;
        if (pattern[i + 1] === 'Q') {
          const end = pattern.indexOf('\\E', i + 2);
          const chars = [...(end < 0 ? pattern.slice(i + 2) : pattern.slice(i + 2, end))];
          i = end < 0 ? pattern.length : end + 2;
          for (const ch of chars) {
            atomStart = out.length;
            out += literal(ch.codePointAt(0)!);
          }
          if (chars.length === 0) atomStart = start;
        } else {
          atomStart = start;
          const escaped = escape(false);
          if (typeof escaped !== 'string') splitsPairs ||= escaped.some(isSurrogate);
          out += typeof escaped === 'string' ? escaped : escaped.map(literal).join('');
        }
        break;
      }
      case '[':
        atomStart = out.length;
        out += charClass();
        break;
      case '(': {
        const kind = /^\(\?(:|=|!|<=|<!|>|<([A-Za-z][A-Za-z0-9]*)>)/.exec(pattern.slice(i));
        if (pattern[i + 1] !== '?') {
          names.push(`_g${names.length + 1}`);
          pushScope(`(?<${names[names.length - 1]}>`, ')');
          i++;
        } else if (kind) {
          const k = kind[1]!;
          if (k === ':') pushScope('(?:', ')');
          else if (k === '>') pushScope(`(?=(?<_p${++helpers}>`, `))\\k<_p${helpers}>`);
          else if (kind[2] !== undefined) {
            if (names.includes(kind[2])) throw invalid(pattern, `Named capturing group <${kind[2]}> is already defined`, i + kind[0].length - 1);
            names.push(kind[2]);
            pushScope(`(?<${kind[2]}>`, ')');
          } else {
            hasLook = true;
            pushScope(`(?${k}`, ')');
          }
          i += kind[0].length;
        } else {
          const fm = /^\(\?([a-zA-Z]*)(?:-([a-zA-Z]*))?([:)])/.exec(pattern.slice(i));
          if (!fm) throw gap(loc, pattern, 'a group of this kind');
          i += fm[0].length;
          if (fm[3] === ':') {
            const flags = { ...scope };
            applyFlags(flags, fm[1]!, fm[2] ?? '');
            pushScope('(?:', ')', { s: flags.s, m: flags.m, x: flags.x, i: flags.i, u: flags.u });
          } else {
            applyFlags(scope, fm[1]!, fm[2] ?? '');
            quant = wasQuant;
          }
        }
        break;
      }
      case ')':
        if (stack.length === 1) throw invalid(pattern, "Unmatched closing ')'", i - 1);
        popScope();
        i++;
        break;
      case '|':
        scope.risky = true;
        out += '|';
        atomStart = -1;
        i++;
        break;
      case '.':
        splitsPairs = true;
        atomStart = out.length;
        out += scope.s ? '[\\s\\S]' : `[^${TERMINATORS}]`;
        i++;
        break;
      case '^':
        hasAnchors = true;
        atomStart = out.length;
        out += scope.m ? LINE_START : '^';
        i++;
        break;
      case '$':
        hasAnchors = true;
        usesDollar = true;
        atomStart = out.length;
        out += scope.m ? LINE_END : AT_END;
        i++;
        break;
      case '*': case '+': case '?': {
        splitsPairs ||= endsInSurrogate(out);
        if (wasQuant === 'greedy' && c === '+') {
          const text = out.slice(atomStart);
          out = `${out.slice(0, atomStart)}(?=(?<_p${++helpers}>${text}))\\k<_p${helpers}>`;
          quant = 'possessive';
        } else if (wasQuant === 'greedy' && c === '?') {
          out += '?';
          quant = 'lazy';
        } else {
          if (wasQuant || atomStart < 0) throw invalid(pattern, `Dangling meta character '${c}'`, i);
          if (c !== '?' && atomStart === lastGroup.start && lastGroup.capturing) looseCaptures = true;
          if (c !== '+') scope.risky = true;
          out += c;
          quant = 'greedy';
        }
        i++;
        break;
      }
      case '{': {
        const m = /^\{(\d+)(?:(,)(\d*))?\}/.exec(pattern.slice(i));
        if (!m) throw gap(loc, pattern, 'a literal {');
        if (wasQuant || atomStart < 0) throw invalid(pattern, "Dangling meta character '{'", i);
        if (m[3] && Number(m[3]) < Number(m[1])) throw invalid(pattern, 'Illegal repetition range', i + m[0].length - 1);
        if (atomStart === lastGroup.start && lastGroup.capturing && m[0] !== '{0,1}' && m[0] !== '{1}') {
          looseCaptures = true;
        }
        splitsPairs ||= endsInSurrogate(out);
        out += m[0];
        i += m[0].length;
        quant = 'greedy';
        break;
      }
      default: {
        atomStart = out.length;
        const code = pattern.codePointAt(i)!;
        const raw = String.fromCodePoint(code);
        out += othersOf(code).length ? literal(code) : c === ']' || c === '}' ? `\\${c}` : raw;
        i += raw.length;
      }
    }
  }
  if (stack.length > 1) throw invalid(pattern, 'Unclosed group', pattern.length);
  const flags = sets ? 'v' : needUnicode ? 'u' : '';
  try {
    new RegExp(`${out}|`, flags);
  } catch {
    throw gap(loc, pattern, 'a syntax error the org words in Java');
  }
  if (looseCaptures && /\\[1-9]|\\k</.test(pattern)) throw gap(loc, pattern, 'a backreference beside a repeated group with an optional or alternative capture');
  if (mayReferUnset(out)) throw gap(loc, pattern, 'a backreference to a group that may have captured nothing');
  return { pattern, source: out, flags, groups: names.length, names, anyCase, splitsPairs, asciiRefs, unicodeRefs, hasAnchors, hasLook, usesDollar, looseCaptures, usesLastMatch };
}
