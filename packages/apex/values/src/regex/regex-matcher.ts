// Matcher state and searching (cases regex/002, 004-006, 163-165): find, matches and lookingAt over a region.
import { ApexException, type SourceLoc } from '@napex/apex-model';
import { backtrack, checkEnds, endsOf, type Search } from './regex-backtracking.ts';
import { checkCase } from './regex-case.ts';
import { hitOf, hitOfExec, regexFor, type Hit } from './regex-replace.ts';
import { gap } from './regex-syntax.ts';
import type { Translated } from './regex-translate.ts';

export type Mode = 'find' | 'matches' | 'lookingAt';

export interface MatcherState {
  re: Translated;
  input: string;
  hit: Hit | null;
  next: number;
  lastMatch: number | 'none found' | undefined;
  failed: Search | undefined;
  from: number;
  to: number;
  anchoring: boolean;
  transparent: boolean;
  ends: (loc: SourceLoc | undefined) => { hitEnd: boolean; requireEnd: boolean };
}

const noEnds = () => ({ hitEnd: false, requireEnd: false });

export function newState(re: Translated, input: string): MatcherState {
  return { re, input, hit: null, next: 0, lastMatch: undefined, failed: undefined, from: 0, to: input.length, anchoring: true, transparent: false, ends: noEnds };
}

export function resetState(s: MatcherState, input?: string): void {
  if (input !== undefined) s.input = input;
  s.hit = null;
  s.lastMatch = undefined;
  s.failed = undefined;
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

function seesOutside(s: MatcherState): boolean {
  if (s.from === 0 && s.to === s.input.length) return false;
  return (s.re.hasLook && (s.transparent || !s.anchoring)) || (s.re.hasAnchors && (!s.anchoring || (s.from > 0 && s.input.startsWith('\r\n', s.from - 1))));
}

export function search(loc: SourceLoc | undefined, s: MatcherState, mode: Mode): Hit | null {
  const t = s.re;
  checkCase(loc, t, s.input);
  const start = mode === 'find' ? Math.max(s.next, s.from) : s.from;
  if (t.usesLastMatch && s.lastMatch === 'none found') throw gap(loc, t.pattern, '\\G after a search that found nothing');
  const lastMatch = typeof s.lastMatch === 'number' ? s.lastMatch : start;
  let hit: Hit | null = null;
  if (mode === 'find' && s.failed) searchAgain(s, s.failed);
  else if (start <= s.to) {
    const asked: Search = { text: s.input, from: s.from, to: s.to, start, anchoring: s.anchoring, transparent: s.transparent, lastMatch, mode };
    hit = t.usesLastMatch || seesOutside(s) ? searchRegion(loc, s, asked) : searchAlone(s, asked);
    s.failed = mode === 'find' && !hit ? asked : undefined;
  }
  s.hit = hit;
  s.lastMatch = hit?.end ?? s.lastMatch ?? 'none found';
  if (mode === 'find') s.next = !hit ? s.to + 1 : hit.end === hit.index ? hit.end + 1 : hit.end;
  else if (hit) s.next = hit.end;
  return hit;
}

function searchAgain(s: MatcherState, failed: Search): void {
  s.ends = (at) => {
    checkEnds(at, s.re, failed);
    return backtrack(at, s.re, { ...failed, start: backtrack(at, s.re, failed).resumesAt }).ends;
  };
}

function searchRegion(loc: SourceLoc | undefined, s: MatcherState, asked: Search): Hit | null {
  const t = s.re;
  const { span, captures, ends } = backtrack(loc, t, asked);
  s.ends = (at) => {
    checkEnds(at, t, asked);
    return ends;
  };
  return span ? hitOf(t, s.input, span, (name) => captures.get(name)) : null;
}

function searchAlone(s: MatcherState, asked: Search): Hit | null {
  const t = s.re;
  const re = regexFor(t, asked.mode !== 'find', asked.mode === 'matches');
  re.lastIndex = asked.start - s.from;
  const m = re.exec(s.input.slice(s.from, s.to));
  const hit = m && hitOfExec(t, s.input, m, s.from);
  s.ends = (at) => endsOf(at, t, asked, hit);
  return hit;
}
