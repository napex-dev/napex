// JSON text to a Node tree (cases json/001-006, 020): Jackson's reader, its positions and its error messages.

import { ApexException, type NativeContext, type Value } from '@napex/apex-model';

import { failAfterNumber, failAtEnd, failChar, failInString, failOpen as failEnd, failPlus, failValue, jsonError, numberEnd, recordedAfterNumber, startsWord, unrecorded, wordEnd } from './json-errors.ts';
import { isDigit, SIMPLE_ESCAPES } from './json-chars.ts';
import { type Node } from './json-node.ts';


export function at(text: string, pos: number, readAhead = 0): string {
  const before = text.slice(0, pos + 1);
  const line = before.split('\n').length;
  const column = pos + 1 - (before.lastIndexOf('\n') + 1) + 1 + readAhead;
  return `[line:${line}, column:${column}]`;
}

export function parse(ctx: NativeContext, text: Value, forType = false): Node {
  if (text === null) throw new ApexException('System.NullPointerException', 'null input to JSON parser');
  const src = (text as { v: string }).v;
  let i = 0;
  const rd = { ctx, src, depth: 0 };
  const open: (Extract<Node, { k: 'obj' | 'arr' }>)[] = [];
  let numberEnded = -1;
  let wordEnded = -1;
  const ws = () => {
    while (i < src.length && ' \t\r\n'.includes(src[i]!)) i++;
  };
  const failOpen = (kind: 'OBJECT' | 'ARRAY', between: boolean): never => {
    if (!between && wordEnded === src.length) unrecorded(rd, `the end of the text after a literal in an ${kind}`);
    return failEnd(rd, kind, between, numberEnded === src.length);
  };
  let sep: { ch: string; i: number } | undefined;
  let leading = sep;
  const keyOf = new Map<Node, string>();
  const value = (): Node => {
    const lead = (leading = sep);
    const node = valueAt();
    if (lead) node.lead = { ...lead, src };
    node.token ??= { src, end: i };
    return node;
  };
  const valueAt = (): Node => {
    ws();
    const c = src[i];
    const pos = i;
    const lead = leading;
    const opened = (node: Extract<Node, { k: 'obj' | 'arr' }>) => {
      if (lead) node.lead = { ...lead, src };
      node.token = { src, end: node.pos + 1 };
      open.push(node);
      return node;
    };
    if (c === undefined) return unrecorded(rd, 'the end of the text where a value belongs');
    if (c === '{') {
      sep = { ch: '{', i };
      i++;
      rd.depth++;
      const entries: [string, Node][] = [];
      const node = opened({ k: 'obj', entries, pos });
      ws();
      if (i >= src.length) return failOpen('OBJECT', false);
      if (src[i] === '}') return i++, rd.depth--, open.pop(), node;
      for (;;) {
        ws();
        if (i >= src.length) return failOpen('OBJECT', true);
        if (src[i] !== '"') return failChar(rd, i, ': was expecting double-quote to start field name');
        const key = stringLit();
        ws();
        if (i >= src.length) return failOpen('OBJECT', true);
        if (src[i] !== ':') return failChar(rd, i, ': was expecting a colon to separate field name and value');
        i++;
        ws();
        if (i >= src.length) return failOpen('OBJECT', true);
        keyOf.set(node, key);
        entries.push([key, value()]);
        ws();
        if (i >= src.length) return failOpen('OBJECT', false);
        if (src[i] === ',') {
          sep = { ch: ',', i };
          i++;
          continue;
        }
        if (src[i] === '}') return i++, rd.depth--, open.pop(), node;
        if (i === numberEnded) return failAfterNumber(rd, i, 'OBJECT');
        return failChar(rd, i, ': was expecting comma to separate OBJECT entries');
      }
    }
    if (c === '[') {
      sep = { ch: '[', i };
      i++;
      rd.depth++;
      const items: Node[] = [];
      const node = opened({ k: 'arr', items, pos });
      ws();
      if (i >= src.length) return failOpen('ARRAY', false);
      if (src[i] === ']') return i++, rd.depth--, open.pop(), node;
      for (;;) {
        ws();
        if (i >= src.length) return failOpen('ARRAY', true);
        items.push(value());
        ws();
        if (i >= src.length) return failOpen('ARRAY', false);
        if (src[i] === ',') {
          sep = { ch: ',', i };
          i++;
          continue;
        }
        if (src[i] === ']') return i++, rd.depth--, open.pop(), node;
        if (i === numberEnded) return failAfterNumber(rd, i, 'ARRAY');
        return failChar(rd, i, ': was expecting comma to separate ARRAY entries');
      }
    }
    if (c === '"') return { k: 'str', v: stringLit(), pos };
    if (c === '-' || isDigit(c)) {
      const end = numberEnd(rd, i);
      const text = src.slice(i, end);
      i = numberEnded = end;
      return { k: 'num', text, pos };
    }
    if (c === '+') return failPlus(rd, i);
    if (startsWord(c)) {
      const word = src.slice(i, wordEnd(rd, i));
      i += word.length;
      wordEnded = i;
      return word === 'true' ? { k: 'bool', v: true } : word === 'false' ? { k: 'bool', v: false } : { k: 'null' };
    }
    return failValue(rd, i);
  };
  const stringLit = (): string => {
    i++;
    let out = '';
    for (;;) {
      if (i >= src.length) return failAtEnd(rd, 'Unexpected end-of-input: was expecting closing quote for a string value');
      const c = src[i++]!;
      if (c === '"') return out;
      if (c.charCodeAt(0) < 0x20) return failInString(rd, i - 1, 'control');
      if (c !== '\\') {
        out += c;
        continue;
      }
      if (i >= src.length) return unrecorded(rd, 'a backslash at the end of the text');
      const e = src[i++]!;
      if (SIMPLE_ESCAPES[e] !== undefined) out += SIMPLE_ESCAPES[e];
      else if (e === 'u') {
        let code = 0;
        for (let k = 0; k < 4; k++, i++) {
          if (i >= src.length) return unrecorded(rd, 'a unicode escape cut short');
          if (!/[0-9a-fA-F]/.test(src[i]!)) return failInString(rd, i, 'hex');
          code = code * 16 + parseInt(src[i]!, 16);
        }
        out += String.fromCharCode(code);
      } else return failInString(rd, i - 1, 'escape');
    }
  };
  ws();
  if (i >= src.length) throw jsonError(`${forType ? 'No' : 'no'} content to map to Object due to end of input`);
  try {
    const root = value();
    if (i === numberEnded && i < src.length && !recordedAfterNumber(src[i]!)) unrecorded(rd, 'text running on after a number');
    return root;
  } catch (e) {
    if (!forType || !(e instanceof ApexException) || open.length === 0) throw e;
    open.forEach((node, k) => {
      node.fail = e;
      const outer = open[k - 1];
      if (outer?.k === 'obj') outer.entries.push([keyOf.get(outer)!, node]);
      else outer?.items.push(node);
    });
    return open[0]!;
  }
}

