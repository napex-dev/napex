// Java regular expression to JS translation (cases regex/*): a Java pattern becomes JS source, flags and a capture-group map.
import { type NativeContext } from '@napex/plugin-api';
import { HSPACE, TERMINATORS, VSPACE, WS, gap, invalid, lit, property } from './regex-syntax.ts';
import type { Scope, Translated } from './regex-types.ts';

export type { Translated };

class NeedClassSets extends Error {}

const END = '(?![\\s\\S])';
const AT_END = `(?=(?:\\r\\n|[${TERMINATORS}])?${END})`;

export function translate(ctx: NativeContext | undefined, pattern: string): Translated {
  try {
    return run(ctx, pattern, false);
  } catch (e) {
    if (e instanceof NeedClassSets) return run(ctx, pattern, true);
    throw e;
  }
}

function run(ctx: NativeContext | undefined, pattern: string, sets: boolean): Translated {
  let i = 0;
  let out = '';
  let globalI = false;
  let needUnicode = false;
  let unicodeCase = false;
  let hasAnchors = false;
  let hasLook = false;
  let usesDollar = false;
  let looseCaptures = false;
  let unpinnedEnds = false;
  let helpers = 0;
  const names: string[] = [];
  const root: Scope = { s: false, m: false, x: false, mods: [], closer: '', start: 0, capStart: 0, risky: false };
  const stack: Scope[] = [root];
  const top = () => stack[stack.length - 1]!;
  // Where the last atom starts in `out` (-1: none yet), and what quantifier follows it.
  let atomStart = -1;
  type Quant = 'greedy' | 'lazy' | 'possessive' | null;
  let quant = null as Quant;
  let lastGroup = { start: -1, capturing: false };

  /** An escape after the backslash at `i`; `inClass` says whether it sits in [...]. Moves i past it. */
  const escape = (inClass: boolean): string => {
    const c = pattern[i + 1];
    if (c === undefined) throw invalid(pattern, 'Unescaped trailing backslash', pattern.length);
    i += 2;
    switch (c) {
      case 'd': case 'D': case 'w': case 'W': case 'n': case 't': case 'r': case 'f':
        return `\\${c}`;
      case 's':
        return inClass ? WS : `[${WS}]`;
      case 'S':
        if (inClass && !sets) throw new NeedClassSets(); // a nested class, which the v flag has (case regex/011)
        return `[^${WS}]`;
      case 'h': case 'v': {
        const body = c === 'h' ? HSPACE : VSPACE;
        return inClass ? body : `[${body}]`;
      }
      case 'H': case 'V':
        if (inClass && !sets) throw new NeedClassSets();
        return `[^${c === 'H' ? HSPACE : VSPACE}]`;
      case 'R':
        if (inClass) throw gap(ctx, pattern, '\\R in a class');
        return `(?:\\r\\n|[${VSPACE}])`;
      case 'b': case 'B':
        if (inClass) throw gap(ctx, pattern, `\\${c} in a class`);
        hasLook = true;
        unpinnedEnds = true;
        return `\\${c}`;
      case 'A': case 'z': case 'Z':
        hasAnchors = true;
        if (c !== 'z') unpinnedEnds = true;
        return c === 'A' ? '(?<![\\s\\S])' : c === 'z' ? END : AT_END;
      case 'e': return '\\x1B';
      case 'a': return '\\x07';
      case 'c': {
        const ch = pattern[i++];
        if (ch === undefined) throw invalid(pattern, 'Illegal control escape sequence', i);
        return `\\x${(ch.charCodeAt(0) ^ 64).toString(16).padStart(2, '0')}`;
      }
      case '0': {
        const m = /^([0-3][0-7]{2}|[0-7]{1,2})/.exec(pattern.slice(i));
        if (!m) throw invalid(pattern, 'Illegal octal escape sequence', i);
        i += m[0].length;
        return `\\x${parseInt(m[0], 8).toString(16).padStart(2, '0')}`;
      }
      case 'x': {
        const braces = /^\{([0-9A-Fa-f]{1,6})\}/.exec(pattern.slice(i));
        if (braces) {
          i += braces[0].length;
          const code = parseInt(braces[1]!, 16);
          if (code > 0xffff) throw gap(ctx, pattern, '\\x{} above U+FFFF');
          return `\\u${code.toString(16).padStart(4, '0')}`;
        }
        if (/^[0-9A-Fa-f]{2}/.test(pattern.slice(i))) {
          i += 2;
          return `\\x${pattern.slice(i - 2, i)}`;
        }
        throw gap(ctx, pattern, '\\x');
      }
      case 'u':
        if (/^[0-9A-Fa-f]{4}/.test(pattern.slice(i))) {
          i += 4;
          return `\\u${pattern.slice(i - 4, i)}`;
        }
        throw gap(ctx, pattern, '\\u');
      case 'p': case 'P': {
        const m = /^\{(\w+)\}/.exec(pattern.slice(i));
        if (!m) throw gap(ctx, pattern, `\\${c}`);
        i += m[0].length;
        const prop = property(m[1]!);
        if (!prop) throw gap(ctx, pattern, `\\${c}{${m[1]}}`);
        if ('unicode' in prop) {
          needUnicode = true;
          return `\\${c}{${prop.unicode}}`;
        }
        if (c === 'P') {
          if (inClass) throw gap(ctx, pattern, '\\P in a class');
          return `[^${prop.posix}]`;
        }
        return inClass ? prop.posix : `[${prop.posix}]`;
      }
      case 'Q': {
        const end = pattern.indexOf('\\E', i);
        const text = end < 0 ? pattern.slice(i) : pattern.slice(i, end);
        i = end < 0 ? pattern.length : end + 2;
        return [...text].map(lit).join('');
      }
      case 'k': {
        const m = /^<(\w+)>/.exec(pattern.slice(i));
        if (!m || inClass) throw gap(ctx, pattern, '\\k');
        i += m[0].length;
        return `\\k<${m[1]}>`;
      }
      default: {
        if (/[1-9]/.test(c) && !inClass) {
          // The first digit, then more while the number is still a group that exists.
          let n = Number(c);
          while (/\d/.test(pattern[i] ?? '') && n * 10 + Number(pattern[i]) <= names.length) n = n * 10 + Number(pattern[i++]);
          return `\\k<${names[n - 1] ?? `_g${n}`}>`;
        }
        if (/[0-9A-Za-z]/.test(c)) throw gap(ctx, pattern, `\\${c}`);
        return lit(c);
      }
    }
  };

  /** A [...] class. Nested classes and && need the `v` flag, so the whole pattern is translated again with it. */
  const charClass = (): string => {
    i++;
    const negated = pattern[i] === '^';
    if (negated) i++;
    // Operands of && are classes of their own in JS.
    const parts = [''];
    let first = true;
    for (;;) {
      const c = pattern[i];
      const body = parts[parts.length - 1]!;
      if (c === undefined) throw invalid(pattern, 'Unclosed character class', pattern.length - 1);
      if (c === ']' && !first) {
        i++;
        const inner = parts.length === 1 ? body : parts.map((p) => `[${p}]`).join('&&');
        return `[${negated ? '^' : ''}${inner}]`;
      }
      first = false;
      if (c === '[') {
        if (!sets) throw new NeedClassSets();
        parts[parts.length - 1] += charClass();
      } else if (c === '&' && pattern[i + 1] === '&') {
        if (!sets) throw new NeedClassSets();
        parts.push('');
        i += 2;
        first = true;
      } else if (c === '\\') {
        parts[parts.length - 1] += escape(true);
      } else if (c === '-' && pattern[i + 1] !== ']' && body !== '' && pattern[i + 1] !== '[') {
        parts[parts.length - 1] += '-';
        i++;
      } else {
        parts[parts.length - 1] += lit(c);
        i++;
      }
    }
  };

  /** A flag group's letters applied to a scope; returns the JS modifier for case-insensitivity, if it changes. */
  const applyFlags = (scope: Scope, on: string, off: string): string => {
    let mod = '';
    for (const [letters, value] of [[on, true], [off, false]] as const) {
      for (const f of letters) {
        if (f === 'i') mod += value ? 'i' : '-i';
        else if (f === 's' || f === 'm' || f === 'x') scope[f] = value;
        else if (f === 'u') unicodeCase = unicodeCase || value;
        else throw gap(ctx, pattern, `the flag ${f}`);
      }
    }
    return mod;
  };

  const pushScope = (opener: string, closer: string, flags: Partial<Scope> = {}) => {
    const parent = top();
    stack.push({ s: parent.s, m: parent.m, x: parent.x, ...flags, mods: [], closer, start: out.length, capStart: names.length, risky: false });
    out += opener;
    atomStart = -1;
  };

  /** Closes the innermost group, and the modifier groups opened inside it. */
  const popScope = () => {
    const scope = stack.pop()!;
    out += ')'.repeat(scope.mods.length) + scope.closer;
    atomStart = scope.start;
    // JS clears a group's captures on each repeat; Java keeps the last ones.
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
          // A quantifier after \Q..\E binds to the last character only.
          const end = pattern.indexOf('\\E', i + 2);
          const chars = [...(end < 0 ? pattern.slice(i + 2) : pattern.slice(i + 2, end))];
          i = end < 0 ? pattern.length : end + 2;
          for (const ch of chars) {
            atomStart = out.length;
            out += lit(ch);
          }
          if (chars.length === 0) atomStart = start;
        } else {
          atomStart = start;
          out += escape(false);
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
            unpinnedEnds = true;
            pushScope(`(?${k}`, ')');
          }
          i += kind[0].length;
        } else {
          const fm = /^\(\?([a-zA-Z]*)(?:-([a-zA-Z]*))?([:)])/.exec(pattern.slice(i));
          if (!fm) throw gap(ctx, pattern, 'a group of this kind');
          i += fm[0].length;
          const leading = out === '' && stack.length === 1 && !root.mods.length;
          if (fm[3] === ':') {
            const next: Partial<Scope> = { s: scope.s, m: scope.m, x: scope.x };
            const tmp = { ...scope, ...next } as Scope;
            const mod = applyFlags(tmp, fm[1]!, fm[2] ?? '');
            pushScope(`(?${mod}:`, ')', { s: tmp.s, m: tmp.m, x: tmp.x });
          } else {
            const mod = applyFlags(scope, fm[1]!, fm[2] ?? '');
            if (mod === 'i' && leading) globalI = true;
            else if (mod !== '' && (mod !== '-i' || globalI || !leading)) {
              scope.mods.push(`(?${mod}:`);
              out += `(?${mod}:`;
            }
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
        // A flag set mid-pattern runs to the end of the group, past the alternation.
        scope.risky = true;
        out += ')'.repeat(scope.mods.length) + '|' + scope.mods.join('');
        atomStart = -1;
        i++;
        break;
      case '.':
        atomStart = out.length;
        out += scope.s ? '[\\s\\S]' : `[^${TERMINATORS}]`;
        i++;
        break;
      case '^':
        hasAnchors = true;
        unpinnedEnds = true;
        atomStart = out.length;
        out += scope.m ? `(?!${END})(?:(?<![\\s\\S])|(?<=[\\n\\u0085\\u2028\\u2029])|(?<=\\r)(?!\\n))` : '^';
        i++;
        break;
      case '$':
        hasAnchors = true;
        usesDollar = true;
        atomStart = out.length;
        out += scope.m ? `(?=(?<!\\r)\\n|[\\r\\u0085\\u2028\\u2029]|${END})` : AT_END;
        i++;
        break;
      case '*': case '+': case '?': {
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
        if (!m) throw gap(ctx, pattern, 'a literal {');
        if (wasQuant || atomStart < 0) throw invalid(pattern, "Dangling meta character '{'", i);
        if (m[3] && Number(m[3]) < Number(m[1])) throw invalid(pattern, 'Illegal repetition range', i + m[0].length - 1);
        if (atomStart === lastGroup.start && lastGroup.capturing && m[0] !== '{0,1}' && m[0] !== '{1}') {
          looseCaptures = true;
        }
        out += m[0];
        i += m[0].length;
        quant = 'greedy';
        break;
      }
      default:
        atomStart = out.length;
        out += c === ']' || c === '}' ? `\\${c}` : c;
        i++;
    }
  }
  if (stack.length > 1) throw invalid(pattern, 'Unclosed group', pattern.length);
  out += ')'.repeat(root.mods.length);
  const flags = `${globalI ? 'i' : ''}${sets ? 'v' : needUnicode ? 'u' : ''}`;
  try {
    new RegExp(`${out}|`, flags);
  } catch {
    throw gap(ctx, pattern, 'a syntax error the org words in Java');
  }
  // A backreference reads a capture, so it cannot take a loose one.
  if (looseCaptures && /\\[1-9]|\\k</.test(pattern)) throw gap(ctx, pattern, 'a backreference beside a repeated group with an optional or alternative capture');
  return { pattern, source: out, flags, groups: names.length, names, unicodeCase, hasAnchors, hasLook, usesDollar, looseCaptures, unpinnedEnds };
}
