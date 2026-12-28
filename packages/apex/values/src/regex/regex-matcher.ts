// Matcher state and searching (cases regex/002, 004-006): find, matches and lookingAt over a region.
import { ApexException, type SourceLoc } from '@napex/apex-model';
import { endsOf, type Search } from './regex-ends.ts';
import { checkCase } from './regex-case.ts';
import { hitOf, regexFor, type Bound, type Hit } from './regex-replace.ts';
import { gap } from './regex-syntax.ts';
import type { Translated } from './regex-translate.ts';

export type Mode = 'find' | 'matches' | 'lookingAt';

export interface MatcherState {
  re: Translated;
  input: string;
  hit: Hit | null;
  next: number;
  from: number;
  to: number;
  anchoring: boolean;
  transparent: boolean;
  ends: (loc: SourceLoc | undefined) => { hitEnd: boolean; requireEnd: boolean };
}

const noEnds = () => ({ hitEnd: false, requireEnd: false });

export function newState(re: Translated, input: string): MatcherState {
  return { re, input, hit: null, next: 0, from: 0, to: input.length, anchoring: true, transparent: false, ends: noEnds };
}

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

function endsAfter(s: MatcherState, mode: Mode, from: number, unanchored: boolean): MatcherState['ends'] {
  const { re: t, hit } = s;
  const searched: Search = { text: s.input.slice(s.from, s.to), from, whole: mode === 'matches', find: mode === 'find' };
  const at = hit && { start: hit.index - s.from, end: hit.end - s.from };
  return (loc) => {
    if (t.unpinnedEnds) throw gap(loc, t.pattern, 'hitEnd and requireEnd of a pattern with lookaround, \\b, ^, \\A or \\Z');
    if (unanchored) throw gap(loc, t.pattern, 'hitEnd and requireEnd of an anchor under non-anchoring bounds');
    return endsOf(loc, t, searched, at);
  };
}

export function search(loc: SourceLoc | undefined, s: MatcherState, mode: Mode): Hit | null {
  const t = s.re;
  checkCase(loc, t, s.input);
  const proper = s.from > 0 || s.to < s.input.length;
  const seesOutside = t.hasAnchors || t.hasLook;
  const sliced = !proper || !seesOutside || (s.anchoring && !s.transparent);
  if (!sliced) {
    if (s.transparent && s.anchoring && t.hasAnchors) throw gap(loc, t.pattern, 'anchors with transparent bounds around a region');
    if (!s.transparent && !s.anchoring && t.hasLook) throw gap(loc, t.pattern, 'lookaround or \\b with opaque, non-anchoring bounds');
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
  if (startAbs <= s.to) s.ends = endsAfter(s, mode, Math.max(startAbs, s.from) - s.from, !sliced && !s.anchoring && t.hasAnchors);
  return s.hit;
}
