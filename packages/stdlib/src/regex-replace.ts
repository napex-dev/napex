// Matching and replacing with a translated Java pattern (cases regex/*): hits, replacement strings, find-all and replaceAll.
import { ApexException, NotImplementedError, type NativeContext } from '@napex/plugin-api';
import { gap } from './regex-syntax.ts';
import type { Translated } from './regex-translate.ts';

/** One match: the text and span of the whole match (index 0) and of each Java group. */
export interface Hit {
  index: number;
  end: number;
  groups: (string | undefined)[];
  spans: ([number, number] | undefined)[];
  named: Record<string, string | undefined>;
}

/** How a match is bounded in the text: it must end at the end of the text, exactly at an index, or by an index. */
export interface Bound {
  whole?: boolean;
  exactEnd?: number;
  maxEnd?: number;
}

/** The pattern as a JS regex with indices; sticky anchors it at lastIndex, otherwise it scans on. */
export function regexFor(t: Translated, sticky: boolean, bound: Bound = {}): RegExp {
  let source = t.source;
  if (bound.whole) source = `(?:${source})(?![\\s\\S])`;
  else if (bound.exactEnd !== undefined) source = `(?:${source})(?<=^[\\s\\S]{${bound.exactEnd}})`;
  else if (bound.maxEnd !== undefined) source = `(?:${source})(?<=^[\\s\\S]{0,${bound.maxEnd}})`;
  return new RegExp(source, `${t.flags}d${sticky ? 'y' : 'g'}`);
}

/** A JS match as a Hit; `offset` is where the matched text starts in the whole input. */
export function hitOf(t: Translated, m: RegExpExecArray, offset = 0): Hit {
  const groups: Hit['groups'] = [m[0]];
  const spans: Hit['spans'] = [[m.index + offset, m.index + offset + m[0].length]];
  const named: Hit['named'] = {};
  t.names.forEach((name, n) => {
    groups.push(m.groups?.[name]);
    const span = m.indices?.groups?.[name];
    spans.push(span ? [span[0] + offset, span[1] + offset] : undefined);
    if (!name.startsWith('_g')) named[name] = m.groups?.[name];
  });
  // Reading a group that may differ from Java's is a gap; the whole match (group 0) is not.
  if (t.looseCaptures) {
    const unread = () => {
      throw gap(undefined, t.pattern, 'a group of a pattern with a repeated group with an optional or alternative capture');
    };
    for (let n = 1; n <= t.names.length; n++) {
      Object.defineProperty(groups, n, { get: unread });
      Object.defineProperty(spans, n, { get: unread });
    }
    for (const name of Object.keys(named)) Object.defineProperty(named, name, { get: unread });
  }
  return { index: spans[0]![0], end: spans[0]![1], groups, spans, named };
}

/** Case-insensitive matching is ASCII-only in Java (without `(?u)`) and Unicode in JS. */
export function checkCase(ctx: NativeContext, t: Translated, input: string): void {
  if (t.flags.includes('i') && !t.unicodeCase && (/[^\x00-\x7f]/.test(input) || /[^\x00-\x7f]/.test(t.pattern))) {
    throw gap(ctx, t.pattern, 'case-insensitive matching of non-ASCII text');
  }
}

/** A Java replacement string for the groups of one match; `$n`, `${name}` and `\x`. */
export function expandReplacement(ctx: NativeContext, repl: string, hit: Hit): string {
  let out = '';
  const groupCount = hit.groups.length - 1;
  for (let i = 0; i < repl.length; i++) {
    const c = repl[i]!;
    if (c === '\\') {
      i++;
      if (i >= repl.length) {
        throw new ApexException(
          'System.StringException',
          "character to be escaped is missing  (Invalid replacement string: '\\'.  '$' should be escaped if you do not intend to use a backreference.  Try using Matcher.quoteReplacement() for your argument)",
        );
      }
      out += repl[i];
    } else if (c === '$') {
      const d = repl[i + 1];
      if (d === undefined || !/[0-9{]/.test(d)) throw new NotImplementedError('a replacement with a $ that names no group', ctx.loc);
      if (d === '{') {
        const name = /^\{(\w+)\}/.exec(repl.slice(i + 1));
        if (!name || !(name[1]! in hit.named)) throw new NotImplementedError('a replacement with an unknown group name', ctx.loc);
        out += hit.named[name[1]!] ?? '';
        i += name[0].length;
      } else {
        // Java reads the first digit, then more digits while the number is still a group.
        let n = Number(d);
        i++;
        if (n > groupCount) throw new ApexException('System.StringException', `Index out of Bounds: No group ${n}`);
        while (/\d/.test(repl[i + 1] ?? '') && n * 10 + Number(repl[i + 1]) <= groupCount) n = n * 10 + Number(repl[++i + 0]);
        out += hit.groups[n] ?? '';
      }
    } else out += c;
  }
  return out;
}

/** Every non-overlapping match of the pattern in the text, as Java's find() walks them. */
export function* matchesOf(t: Translated, input: string): Generator<Hit> {
  const re = regexFor(t, false);
  let from = 0;
  while (from <= input.length) {
    re.lastIndex = from;
    const m = re.exec(input);
    if (!m) return;
    yield hitOf(t, m);
    from = m[0] === '' ? m.index + 1 : m.index + m[0].length;
  }
}

/** String.replaceAll / replaceFirst, and Matcher's. */
export function replaceMatches(ctx: NativeContext, t: Translated, input: string, repl: string, all: boolean): string {
  checkCase(ctx, t, input);
  let out = '';
  let last = 0;
  for (const hit of matchesOf(t, input)) {
    out += input.slice(last, hit.index) + expandReplacement(ctx, repl, hit);
    last = hit.end;
    if (!all) break;
  }
  return out + input.slice(last);
}
