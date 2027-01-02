// A backtracking pass over the translated pattern, in the order the org tries it: it finds matches in a region whose edges the pattern can see, and notes for hitEnd and requireEnd whether it read the end (cases regex/006, 010, 073, 163-165).
import { NotImplementedError, type SourceLoc } from '@napex/apex-model';
import { jsFold } from './regex-case.ts';
import type { Hit } from './regex-replace.ts';
import { gap } from './regex-syntax.ts';
import { AT_END, BEGIN, END, LAST_MATCH, LINE_END, LINE_START, TERMINATOR_SET, type Translated } from './regex-translate.ts';

export interface Ends {
  hitEnd: boolean;
  requireEnd: boolean;
}

export interface Search {
  text: string;
  from: number;
  to: number;
  start: number;
  anchoring: boolean;
  transparent: boolean;
  lastMatch: number;
  mode: 'find' | 'matches' | 'lookingAt';
}

type Span = readonly [start: number, end: number];

export interface Found {
  ends: Ends;
  span: Span | undefined;
  captures: ReadonlyMap<string, Span>;
  resumesAt: number;
}

type Place = 'begin' | 'lineStart' | 'end' | 'dollar' | 'lineEnd' | 'lastMatch';

type Node =
  | { k: 'atom'; test: RegExp }
  | { k: 'seq'; items: Node[] }
  | { k: 'alt'; branches: Node[] }
  | { k: 'capture'; name: string; node: Node }
  | { k: 'atomic'; node: Node }
  | { k: 'look'; ahead: boolean; negative: boolean; node: Node }
  | { k: 'rep'; node: Node; min: number; max: number; lazy: boolean }
  | { k: 'ref'; name: string; anyCase: boolean }
  | { k: 'wordEdge'; negative: boolean }
  | { k: Place };

const STEPS = 5_000_000;
const PLACES: [string, Place][] = [
  [LAST_MATCH, 'lastMatch'],
  [LINE_START, 'lineStart'],
  [LINE_END, 'lineEnd'],
  [AT_END, 'dollar'],
  [BEGIN, 'begin'],
  [END, 'end'],
  ['^', 'begin'],
];
const ESCAPE = /^\\(?:[pP]\{[^}]*\}|x[0-9A-Fa-f]{2}|u[0-9A-Fa-f]{4}|c[\s\S]|[\s\S])/;

function classLength(source: string, from: number): number {
  let depth = 0;
  let i = from;
  do {
    if (source[i] === '\\') i++;
    else if (source[i] === '[') depth++;
    else if (source[i] === ']') depth--;
    i++;
  } while (depth > 0 && i < source.length);
  return i - from;
}

function parse(loc: SourceLoc | undefined, t: Translated): Node {
  const src = t.source;
  let i = 0;
  const refuse = (what: string) => gap(loc, t.pattern, `a match in a region or its hitEnd with ${what}`);
  const take = (text: string) => {
    if (!src.startsWith(text, i)) throw refuse('this pattern');
    i += text.length;
  };
  const alt = (): Node => {
    const branches = [seq()];
    while (src[i] === '|') {
      i++;
      branches.push(seq());
    }
    return branches.length === 1 ? branches[0]! : { k: 'alt', branches };
  };
  const seq = (): Node => {
    const items: Node[] = [];
    while (i < src.length && src[i] !== '|' && src[i] !== ')') items.push(repeated(atom()));
    return { k: 'seq', items };
  };
  const atomOf = (text: string): Node => ({ k: 'atom', test: new RegExp(text, `${t.flags}y`) });
  const atom = (): Node => {
    const place = PLACES.find(([text]) => src.startsWith(text, i));
    if (place) {
      i += place[0].length;
      return { k: place[1] };
    }
    const rest = src.slice(i);
    const atomic = /^\(\?=\(\?<(_p\d+)>/.exec(rest);
    if (atomic) {
      i += atomic[0].length;
      const node = alt();
      take(`))\\k<${atomic[1]}>`);
      return { k: 'atomic', node };
    }
    const looseRef = /^\(\?i:\\k<(\w+)>\)/.exec(rest);
    if (looseRef) {
      i += looseRef[0].length;
      return { k: 'ref', name: looseRef[1]!, anyCase: true };
    }
    const look = /^\(\?(<?)([=!])/.exec(rest);
    if (look) {
      i += look[0].length;
      const node = alt();
      take(')');
      return { k: 'look', ahead: !look[1], negative: look[2] === '!', node };
    }
    const group = /^\((?:\?(?:<([A-Za-z_]\w*)>|:))?/.exec(rest);
    if (group) {
      if (group[0] === '(' && src[i + 1] === '?') throw refuse('this pattern');
      i += group[0].length;
      const node = alt();
      take(')');
      return group[1] ? { k: 'capture', name: group[1], node } : node;
    }
    const ref = /^\\k<(\w+)>/.exec(rest);
    if (ref) {
      i += ref[0].length;
      return { k: 'ref', name: ref[1]!, anyCase: false };
    }
    if (/^\\[bB]/.test(rest)) {
      i += 2;
      return { k: 'wordEdge', negative: rest[1] === 'B' };
    }
    const text = src[i] === '[' ? rest.slice(0, classLength(src, i)) : src[i] === '\\' ? ESCAPE.exec(rest)![0] : String.fromCodePoint(src.codePointAt(i)!);
    i += text.length;
    return atomOf(text);
  };
  const repeated = (node: Node): Node => {
    const q = /^(?:([*+?])|\{(\d+)(,(\d*))?\})(\?)?/.exec(src.slice(i));
    if (!q) return node;
    i += q[0].length;
    const min = q[1] ? (q[1] === '+' ? 1 : 0) : Number(q[2]);
    const max = q[1] ? (q[1] === '?' ? 1 : Infinity) : !q[3] ? min : q[4] ? Number(q[4]) : Infinity;
    return { k: 'rep', node, min, max, lazy: !!q[5] };
  };
  const root = alt();
  if (i < src.length) throw refuse('this pattern');
  return root;
}

type Width = readonly [min: number, max: number];

function widthOf(node: Node): Width {
  switch (node.k) {
    case 'atom':
      return [1, 2];
    case 'seq':
      return node.items.map(widthOf).reduce(([min, max], [more, most]) => [min + more, max + most], [0, 0]);
    case 'alt': {
      const widths = node.branches.map(widthOf);
      return [Math.min(...widths.map(([min]) => min)), Math.max(...widths.map(([, max]) => max))];
    }
    case 'capture':
    case 'atomic':
      return widthOf(node.node);
    case 'rep': {
      const [min, max] = widthOf(node.node);
      return [min * node.min, max && node.max ? max * node.max : 0];
    }
    case 'ref':
      return [0, Infinity];
    default:
      return [0, 0];
  }
}

const isWord = (c: string | undefined): boolean => c !== undefined && /\w/.test(c);

type Next = (at: number) => boolean;

function run(loc: SourceLoc | undefined, t: Translated, root: Node, s: Search): Found {
  const { text } = s;
  let { from, to } = s;
  const ends: Ends = { hitEnd: false, requireEnd: false };
  let captures = new Map<string, Span>();
  let resumesAt = s.start;
  let steps = 0;
  const step = () => {
    if (++steps > STEPS) throw gap(loc, t.pattern, `a match of more than ${STEPS} steps`);
  };
  const folded = (part: string): string => [...part].map((c) => jsFold(c, /[uv]/.test(t.flags))).join('');
  const read = (node: Node & { k: 'atom' }, at: number): number => {
    step();
    if (at >= to) {
      ends.hitEnd = true;
      return -1;
    }
    node.test.lastIndex = at;
    return node.test.test(text) && node.test.lastIndex <= to ? node.test.lastIndex : -1;
  };
  const atEdge = (kind: Place, at: number): boolean => {
    const [first, last] = s.anchoring ? [from, to] : [0, text.length];
    const breaks = (place: number) => TERMINATOR_SET.test(text[place] ?? '');
    const splitsBreak = text[at] === '\n' && text[at - 1] === '\r';
    if (kind === 'lastMatch') return at === s.lastMatch;
    if (kind === 'begin') return at === first;
    if (kind === 'lineStart' && at !== last) return at <= first || (breaks(at - 1) && !splitsBreak);
    if (kind === 'lineEnd' && at < last) return breaks(at) && !splitsBreak;
    const closes = kind === 'dollar' && at < last && ((at === last - 1 && breaks(at) && !splitsBreak) || (at === last - 2 && text.startsWith('\r\n', at)));
    if (at !== last && !closes) return false;
    ends.hitEnd = true;
    if (kind === 'dollar' || kind === 'lineEnd') ends.requireEnd = true;
    return kind !== 'lineStart';
  };
  const atWordEdge = (at: number): boolean => {
    const [first, last] = s.transparent ? [0, text.length] : [from, to];
    if (at >= last) ends.hitEnd = ends.requireEnd = true;
    return (at > first && isWord(text[at - 1])) !== (at < last && isWord(text[at]));
  };
  const looks = (node: Node & { k: 'look' }, at: number): boolean => {
    const region = [from, to] as const;
    const held = captures;
    captures = new Map(held);
    if (s.transparent && node.ahead) to = text.length;
    if (s.transparent && !node.ahead) from = 0;
    if (node.ahead && node.negative && at >= to) ends.requireEnd = true;
    let found = false;
    if (node.ahead) found = match(node.node, at, (end) => ((resumesAt = end), true));
    else {
      const [min, max] = widthOf(node.node);
      for (let start = at - min; !found && start >= Math.max(from, at - max); start--) found = match(node.node, start, (end) => end === at);
    }
    [from, to] = region;
    if (!found || node.negative) captures = held;
    return found !== node.negative;
  };
  const undoing = (act: () => boolean): boolean => {
    const held = new Map(captures);
    if (act()) return true;
    captures = held;
    return false;
  };
  const match = (node: Node, at: number, next: Next): boolean => {
    step();
    switch (node.k) {
      case 'atom': {
        const end = read(node, at);
        return end >= 0 && next(end);
      }
      case 'seq': {
        const rest = (n: number, pos: number): boolean => (n === node.items.length ? next(pos) : match(node.items[n]!, pos, (end) => rest(n + 1, end)));
        return rest(0, at);
      }
      case 'alt':
        return node.branches.some((branch) => match(branch, at, next));
      case 'capture':
        return match(node.node, at, (end) => {
          const before = captures.get(node.name);
          captures.set(node.name, [at, end]);
          if (next(end)) return true;
          if (before === undefined) captures.delete(node.name);
          else captures.set(node.name, before);
          return false;
        });
      case 'atomic':
        return undoing(() => {
          const end = firstEnd(node.node, at);
          return end >= 0 && next(end);
        });
      case 'look':
        return undoing(() => looks(node, at) && next(at));
      case 'rep':
        return node.node.k === 'atom' ? repeatOne(node, node.node, at, next) : repeatGroup(node, at, 0, next);
      case 'ref': {
        const held = captures.get(node.name);
        if (held === undefined) return false;
        const wanted = text.slice(...held);
        const end = at + wanted.length;
        if (end > to) {
          ends.hitEnd = true;
          return false;
        }
        const found = text.slice(at, end);
        return (node.anyCase ? folded(found) === folded(wanted) : found === wanted) && next(end);
      }
      case 'wordEdge':
        return atWordEdge(at) !== node.negative && next(at);
      default:
        return atEdge(node.k, at) && next(at);
    }
  };
  const firstEnd = (node: Node, at: number): number => {
    let end = -1;
    const taken = (inner: Node, start: number) => match(inner, start, (to) => ((end = to), true));
    if (node.k !== 'rep' || node.node.k === 'atom' || node.lazy || node.min > 1) return taken(node, at) ? end : -1;
    let reached = at;
    for (let count = 0; count < node.max; count++) {
      if (!undoing(() => taken(node.node, reached))) return count < node.min ? -1 : reached;
      if (end === reached) return reached;
      reached = end;
    }
    return reached;
  };
  const repeatOne = (node: Node & { k: 'rep' }, one: Node & { k: 'atom' }, at: number, next: Next): boolean => {
    const reached = [at];
    const more = (): boolean => {
      const end = read(one, reached.at(-1)!);
      return end >= 0 && !!reached.push(end);
    };
    while (reached.length <= node.min) if (!more()) return false;
    if (node.lazy) {
      for (;;) {
        if (next(reached.at(-1)!)) return true;
        if (reached.length > node.max || !more()) return false;
      }
    }
    while (reached.length <= node.max && more());
    for (let count = reached.length - 1; count >= node.min; count--) if (next(reached[count]!)) return true;
    return false;
  };
  const repeatGroup = (node: Node & { k: 'rep' }, at: number, count: number, next: Next): boolean => {
    const again = () => match(node.node, at, (end) => (end === at && count >= node.min ? next(end) : repeatGroup(node, end, count + 1, next)));
    if (count < node.min) return again();
    if (count === node.max) return next(at);
    return node.lazy ? next(at) || again() : again() || next(at);
  };
  let span: Span | undefined;
  const last = s.mode !== 'find' || startsAtBegin(root) ? s.start : to - widthOf(root)[0];
  for (let start = s.start; start <= last && !span; start++) {
    match(root, start, (end) => {
      if (s.mode === 'matches' && end !== to) return false;
      span = [start, end];
      return true;
    });
  }
  if (!span && s.mode === 'find' && !startsAtBegin(root)) ends.hitEnd = true;
  return { ends, span, captures, resumesAt };
}

const startsAtBegin = (root: Node): boolean => root.k === 'seq' && root.items[0]?.k === 'begin';

export function backtrack(loc: SourceLoc | undefined, t: Translated, s: Search): Found {
  try {
    return run(loc, t, parse(loc, t), s);
  } catch (e) {
    if (!(e instanceof RangeError)) throw e;
    throw new NotImplementedError(`a match of the pattern ${t.pattern} over an input this long`, loc);
  }
}

export function checkEnds(loc: SourceLoc | undefined, t: Translated, { text, from, to, transparent }: Search): void {
  if (/[\ud800-\udfff]/.test(transparent ? text : text.slice(from, to))) throw gap(loc, t.pattern, 'hitEnd and requireEnd over characters above U+FFFF');
  if (t.pattern.includes('\\R')) throw gap(loc, t.pattern, 'hitEnd and requireEnd of \\R');
}

export function endsOf(loc: SourceLoc | undefined, t: Translated, s: Search, hit: Hit | null): Ends {
  checkEnds(loc, t, s);
  const { ends, span } = backtrack(loc, t, s);
  if (span?.[0] !== hit?.index || span?.[1] !== hit?.end) throw gap(loc, t.pattern, 'hitEnd and requireEnd where the two passes over the pattern differ');
  return ends;
}
