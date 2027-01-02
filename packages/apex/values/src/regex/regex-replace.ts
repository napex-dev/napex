// Matching and replacing with a translated Java pattern (cases regex/*): hits, replacement strings, find-all and replaceAll.
import { ApexException, NotImplementedError, type SourceLoc } from '@napex/apex-model';
import { gap } from './regex-syntax.ts';
import { checkCase } from './regex-case.ts';
import type { Translated } from './regex-translate.ts';

export interface Hit {
  index: number;
  end: number;
  groups: (string | undefined)[];
  spans: (readonly [number, number] | undefined)[];
  named: Record<string, string | undefined>;
}

export function regexFor(t: Translated, sticky: boolean, whole = false): RegExp {
  if (t.usesLastMatch) throw gap(undefined, t.pattern, '\\G outside a Matcher');
  const source = whole ? `(?:${t.source})(?![\\s\\S])` : t.source;
  return new RegExp(source, `${t.flags}d${sticky ? 'y' : 'g'}`);
}

type SpanOf = (name: string) => readonly [number, number] | undefined;

export function hitOf(t: Translated, input: string, whole: readonly [number, number], spanOf: SpanOf): Hit {
  const textAt = (span: readonly [number, number] | undefined) => span && input.slice(...span);
  const groups: Hit['groups'] = [textAt(whole)];
  const spans: Hit['spans'] = [whole];
  const named: Hit['named'] = {};
  for (const name of t.names) {
    const span = spanOf(name);
    spans.push(span);
    groups.push(textAt(span));
    if (!name.startsWith('_g')) named[name] = textAt(span);
  }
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
  return { index: whole[0], end: whole[1], groups, spans, named };
}

export function hitOfExec(t: Translated, input: string, m: RegExpExecArray, offset = 0): Hit {
  const shifted = (span: [number, number] | undefined) => span && ([span[0] + offset, span[1] + offset] as const);
  return hitOf(t, input, shifted(m.indices![0])!, (name) => shifted(m.indices!.groups?.[name]));
}

function expandReplacement(loc: SourceLoc | undefined, repl: string, hit: Hit): string {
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
      if (d === undefined || !/[0-9{]/.test(d)) throw new NotImplementedError('a replacement with a $ that names no group', loc);
      if (d === '{') {
        const name = /^\{(\w+)\}/.exec(repl.slice(i + 1));
        if (!name || !(name[1]! in hit.named)) throw new NotImplementedError('a replacement with an unknown group name', loc);
        out += hit.named[name[1]!] ?? '';
        i += name[0].length;
      } else {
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

export function* matchesOf(t: Translated, input: string): Generator<Hit> {
  const re = regexFor(t, false);
  let from = 0;
  while (from <= input.length) {
    re.lastIndex = from;
    const m = re.exec(input);
    if (!m) return;
    yield hitOfExec(t, input, m);
    from = m[0] === '' ? m.index + 1 : m.index + m[0].length;
  }
}

export function replaceMatches(loc: SourceLoc | undefined, t: Translated, input: string, repl: string, all: boolean): string {
  checkCase(loc, t, input);
  let out = '';
  let last = 0;
  for (const hit of matchesOf(t, input)) {
    out += input.slice(last, hit.index) + expandReplacement(loc, repl, hit);
    last = hit.end;
    if (!all) break;
  }
  return out + input.slice(last);
}
