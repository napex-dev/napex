// Matcher.hitEnd and requireEnd: a backtracking pass over the translated pattern, in the order the org tries it, that notes whether it read the end of the input (cases regex/006, 010, 073).
import { NotImplementedError, type SourceLoc } from '@napex/apex-model';
import { jsFold } from './regex-case.ts';
import { gap } from './regex-syntax.ts';
import { AT_END, END, LINE_END, TERMINATOR_SET, type Translated } from './regex-translate.ts';

export interface Ends {
  hitEnd: boolean;
  requireEnd: boolean;
}

export interface Search {
  text: string;
  from: number;
  whole: boolean;
  find: boolean;
}

type Node =
  | { k: 'atom'; test: RegExp }
  | { k: 'seq'; items: Node[] }
  | { k: 'alt'; branches: Node[] }
  | { k: 'capture'; name: string; node: Node }
  | { k: 'atomic'; node: Node }
  | { k: 'rep'; node: Node; min: number; max: number; lazy: boolean }
  | { k: 'ref'; name: string; anyCase: boolean }
  | { k: 'end' | 'dollar' | 'lineEnd' };

const STEPS = 200000;
const ANCHORS: [string, 'end' | 'dollar' | 'lineEnd'][] = [
  [LINE_END, 'lineEnd'],
  [AT_END, 'dollar'],
  [END, 'end'],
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
  const refuse = (what: string) => gap(loc, t.pattern, `hitEnd and requireEnd of ${what}`);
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
    const anchor = ANCHORS.find(([text]) => src.startsWith(text, i));
    if (anchor) {
      i += anchor[0].length;
      return { k: anchor[1] };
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
    const group = /^\((?:\?(?:<([A-Za-z_]\w*)>|:))?/.exec(rest);
    if (group) {
      if (group[0] === '(' && src[i + 1] === '?') throw refuse('a lookaround');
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
    if (src[i] === '^' || /^\\[bB]/.test(rest)) throw refuse('an anchor or a word boundary');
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

type Next = (at: number) => boolean;

function run(loc: SourceLoc | undefined, t: Translated, root: Node, s: Search): { ends: Ends; end: number; start: number } {
  const { text } = s;
  const ends: Ends = { hitEnd: false, requireEnd: false };
  const captures = new Map<string, string>();
  let steps = 0;
  const folded = (part: string): string => [...part].map((c) => jsFold(c, /[uv]/.test(t.flags))).join('');
  const readable = (at: number): boolean => {
    if (at < text.length) return true;
    ends.hitEnd = true;
    return false;
  };
  const test = (node: Node & { k: 'atom' }, at: number): boolean => {
    if (++steps > STEPS) throw gap(loc, t.pattern, `hitEnd and requireEnd after more than ${STEPS} steps`);
    if (!readable(at)) return false;
    node.test.lastIndex = at;
    return node.test.test(text);
  };
  const passes = (kind: 'end' | 'dollar' | 'lineEnd', at: number): boolean => {
    const left = text.length - at;
    const terminator = TERMINATOR_SET.test(text[at] ?? '');
    if (kind === 'lineEnd' && terminator) return !(text[at] === '\n' && text[at - 1] === '\r');
    const passed = left === 0 || (kind === 'dollar' && ((left === 1 && terminator) || (left === 2 && text.startsWith('\r\n', at))));
    if (!passed) return false;
    ends.hitEnd = true;
    if (kind !== 'end') ends.requireEnd = true;
    return true;
  };
  const match = (node: Node, at: number, next: Next): boolean => {
    if (++steps > STEPS) throw gap(loc, t.pattern, `hitEnd and requireEnd after more than ${STEPS} steps`);
    switch (node.k) {
      case 'atom':
        return test(node, at) && next(at + 1);
      case 'seq': {
        const from = (n: number, pos: number): boolean => (n === node.items.length ? next(pos) : match(node.items[n]!, pos, (to) => from(n + 1, to)));
        return from(0, at);
      }
      case 'alt':
        return node.branches.some((branch) => match(branch, at, next));
      case 'capture':
        return match(node.node, at, (to) => {
          const before = captures.get(node.name);
          captures.set(node.name, text.slice(at, to));
          if (next(to)) return true;
          if (before === undefined) captures.delete(node.name);
          else captures.set(node.name, before);
          return false;
        });
      case 'atomic': {
        let end = -1;
        return match(node.node, at, (to) => ((end = to), true)) && next(end);
      }
      case 'rep':
        return node.node.k === 'atom' ? repeatOne(node, node.node, at, next) : repeatGroup(node, at, 0, next);
      case 'ref': {
        const held = captures.get(node.name);
        if (held === undefined) return false;
        if (at + held.length > text.length) {
          ends.hitEnd = true;
          return false;
        }
        const found = text.slice(at, at + held.length);
        const same = node.anyCase ? folded(found) === folded(held) : found === held;
        return same && next(at + held.length);
      }
      default:
        return passes(node.k, at) && next(at);
    }
  };
  const repeatOne = (node: Node & { k: 'rep' }, one: Node & { k: 'atom' }, at: number, next: Next): boolean => {
    let count = 0;
    while (count < node.min) {
      if (!test(one, at + count)) return false;
      count++;
    }
    if (node.lazy) {
      for (;;) {
        if (next(at + count)) return true;
        if (count === node.max || !test(one, at + count)) return false;
        count++;
      }
    }
    while (count < node.max && test(one, at + count)) count++;
    for (; count >= node.min; count--) if (next(at + count)) return true;
    return false;
  };
  const repeatGroup = (node: Node & { k: 'rep' }, at: number, count: number, next: Next): boolean => {
    const again = () => match(node.node, at, (to) => (to === at && count >= node.min ? next(to) : repeatGroup(node, to, count + 1, next)));
    if (count < node.min) return again();
    if (count === node.max) return next(at);
    return node.lazy ? next(at) || again() : again() || next(at);
  };
  let end = -1;
  const accept: Next = (to) => {
    if (s.whole && to !== text.length) return false;
    end = to;
    return true;
  };
  let start = s.from;
  const last = s.find ? text.length : s.from;
  while (!match(root, start, accept) && start < last) start++;
  return { ends, end, start };
}

export function endsOf(loc: SourceLoc | undefined, t: Translated, s: Search, hit: { start: number; end: number } | null): Ends {
  if (/[\ud800-\udfff]/.test(s.text)) throw gap(loc, t.pattern, 'hitEnd and requireEnd over characters above U+FFFF');
  if (t.pattern.includes('\\R')) throw gap(loc, t.pattern, 'hitEnd and requireEnd of \\R');
  let outcome: ReturnType<typeof run>;
  try {
    outcome = run(loc, t, parse(loc, t), s);
  } catch (e) {
    if (!(e instanceof RangeError)) throw e;
    throw new NotImplementedError(`hitEnd and requireEnd of the pattern ${t.pattern} over an input this long`, loc);
  }
  const { ends, end, start } = outcome;
  const agrees = hit ? end === hit.end && start === hit.start : end < 0;
  if (!agrees) throw gap(loc, t.pattern, 'hitEnd and requireEnd where the two passes over the pattern differ');
  return s.find && !hit ? { hitEnd: true, requireEnd: ends.requireEnd } : ends;
}
