// Matcher state and searching (cases regex/002, 004-006): find, matches and lookingAt over a region, and hitEnd and requireEnd.
import { ApexException, type NativeContext } from '@napex/plugin-api';
import { checkCase, hitOf, regexFor, type Bound, type Hit } from './regex-replace.ts';
import { gap } from './regex-syntax.ts';
import type { Translated } from './regex-translate.ts';

export type Mode = 'find' | 'matches' | 'lookingAt';

export interface MatcherState {
  re: Translated;
  input: string;
  /** The last match, or null if the last search found none. */
  hit: Hit | null;
  /** Where the next find() starts. */
  next: number;
  /** The region: matching sees only input[from, to) unless the bounds are transparent. */
  from: number;
  to: number;
  anchoring: boolean;
  transparent: boolean;
  /** What hitEnd() and requireEnd() answer for the last search; worked out when asked. */
  ends: (ctx: NativeContext) => { hitEnd: boolean; requireEnd: boolean };
}

const noEnds = () => ({ hitEnd: false, requireEnd: false });

export function newState(re: Translated, input: string): MatcherState {
  return { re, input, hit: null, next: 0, from: 0, to: input.length, anchoring: true, transparent: false, ends: noEnds };
}

/** Forgets the last match and the region; `input` replaces the text. The bounds settings stay. */
export function resetState(s: MatcherState, input?: string): void {
  if (input !== undefined) s.input = input;
  s.hit = null;
  s.from = 0;
  s.to = s.input.length;
  s.next = 0;
}

const outOfBounds = (what: string) => new ApexException('System.StringException', `Start/end index out of bounds: ${what}`);

export function setRegion(s: MatcherState, start: number, end: number): void {
  const len = s.input.length;
  if (start < 0 || start > len) throw outOfBounds('start');
  if (end < 0 || end > len) throw outOfBounds('end');
  if (start > end) throw outOfBounds('start > end');
  resetState(s);
  s.from = start;
  s.to = end;
  s.next = start;
}

/** Candidate characters that could follow the text: the pattern's own plus a few common ones. */
function alphabet(t: Translated): string[] {
  const own = [...new Set(t.pattern.match(/[A-Za-z0-9]/g) ?? [])];
  return [...new Set([...own, 'a', '0', ' ', '\n', '_'])].slice(0, 12);
}

/** hitEnd: more input could have changed the search; requireEnd: more input would have undone the match. */
function endsOf(t: Translated, text: string, startRel: number, found: boolean): () => { hitEnd: boolean; requireEnd: boolean } {
  return () => {
    const at = (txt: string) => {
      const re = regexFor(t, true);
      re.lastIndex = startRel;
      const m = re.exec(txt);
      return m ? m.index + m[0].length : -1;
    };
    const base = at(text);
    const tails = alphabet(t);
    const longer = tails.flatMap((a) => [a, ...tails.map((b) => a + b)]);
    let hitEnd = false;
    let broken = false;
    for (const tail of longer) {
      const probe = at(text + tail);
      if (probe !== base) hitEnd = true;
      if (found && probe < 0) broken = true;
    }
    return { hitEnd, requireEnd: broken && t.usesDollar };
  };
}

/** Runs one search over the region and records the result; returns the hit. */
export function search(ctx: NativeContext, s: MatcherState, mode: Mode): Hit | null {
  const t = s.re;
  checkCase(ctx, t, s.input);
  const proper = s.from > 0 || s.to < s.input.length;
  const sliced = !proper || (s.anchoring && !s.transparent);
  if (!sliced) {
    if (s.transparent && s.anchoring && t.hasAnchors) throw gap(ctx, t.pattern, 'anchors with transparent bounds around a region');
    if (!s.transparent && !s.anchoring && t.hasLook) throw gap(ctx, t.pattern, 'lookaround or \\b with opaque, non-anchoring bounds');
  }
  const text = sliced ? s.input.slice(s.from, s.to) : s.input;
  const offset = sliced ? s.from : 0;
  const bound: Bound = sliced
    ? mode === 'matches' ? { whole: true } : {}
    : mode === 'matches' ? { exactEnd: s.to } : { maxEnd: s.to };
  let startAbs = mode === 'find' ? s.next : s.from;
  let m: RegExpExecArray | null = null;
  if (startAbs <= s.to) {
    const re = regexFor(t, mode !== 'find', bound);
    re.lastIndex = Math.max(startAbs, s.from) - offset;
    m = re.exec(text);
  }
  s.hit = m ? hitOf(t, m, offset) : null;
  if (mode === 'find') s.next = !s.hit ? s.to + 1 : s.hit.end === s.hit.index ? s.hit.end + 1 : s.hit.end;
  else if (s.hit) s.next = s.hit.end;
  startAbs = s.hit ? s.hit.index : s.from;
  const region = s.input.slice(s.from, s.to);
  // What the cases pin is a pattern without lookaround, \b, ^, \A or \Z; the org's answer for those is not guessed (case regex/010).
  s.ends = t.unpinnedEnds ? (at) => { throw gap(at, t.pattern, 'hitEnd and requireEnd of a pattern with lookaround, \\b, ^, \\A or \\Z'); } : mode === 'find' && !s.hit ? () => ({ hitEnd: true, requireEnd: false }) : endsOf(t, region, startAbs - s.from, s.hit !== null);
  return s.hit;
}
