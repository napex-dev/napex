// System.JSONGenerator (cases jsonstream/001-006, 015, 018): JSON written value by value, compact or
// in Jackson's default pretty format, with Jackson's errors for a write out of sequence.

import {
  ApexException,
  Decimal,
  definePlugin,
  formatDouble,
  type NativeContext,
  type NativeInstanceMethod,
  type Value,
  string,
  boolean,
  blobOf,
} from '@napex/plugin-api';
import { jsonError } from './json-read.ts';
import { quote, toNode, withDatetimeZone, type Node } from './json.ts';
import { toId } from './id.ts';

const GENERATOR = 'JSONGenerator';

/** One open object or array. `named`: a field name was written and its value is due. */
interface Open {
  kind: 'object' | 'array';
  empty: boolean;
  named: boolean;
}

interface GeneratorState {
  pretty: boolean;
  out: string;
  open: Open[];
  roots: number;
  closed: boolean;
}

type Kind = 'text' | 'number' | 'null' | 'boolean' | 'object' | 'array';

const EXPECTING_NAME: Record<Kind, string> = {
  text: 'write text value',
  number: 'write number',
  null: 'write null value',
  boolean: 'write boolean value',
  object: 'start an object',
  array: 'start an array',
};

const stateOf = (self: Value): GeneratorState => (self as { v: { native: GeneratorState } }).v.native;
const objectsOpen = (g: GeneratorState) => g.open.filter((o) => o.kind === 'object').length;
const indent = (levels: number) => '  '.repeat(levels);

function writable(g: GeneratorState): GeneratorState {
  // The org fails here with an unrecoverable system error whose text is random (cases jsonstream/015).
  if (g.closed) throw new ApexException('System.UnexpectedException', 'Salesforce System Error: the JSONGenerator is closed');
  return g;
}

/** The separator before a value, and the check that a value is due. */
function beforeValue(g: GeneratorState, kind: Kind): void {
  const top = g.open[g.open.length - 1];
  if (!top) {
    if (g.roots++ > 0) g.out += ' ';
  } else if (top.kind === 'array') {
    g.out += top.empty ? (g.pretty ? ' ' : '') : g.pretty ? ', ' : ',';
    top.empty = false;
  } else {
    if (!top.named) throw jsonError(`Can not ${EXPECTING_NAME[kind]}, expecting field name`);
    top.named = false;
    g.out += g.pretty ? ' : ' : ':';
  }
}

function writeName(g: GeneratorState, name: string): void {
  const top = g.open[g.open.length - 1];
  if (top?.kind !== 'object' || top.named) throw jsonError('Can not write a field name, expecting a value');
  if (!top.empty) g.out += ',';
  top.empty = false;
  top.named = true;
  if (g.pretty) g.out += `\n${indent(objectsOpen(g))}`;
  g.out += quote(name);
}

function start(g: GeneratorState, kind: 'object' | 'array'): void {
  beforeValue(g, kind);
  g.out += kind === 'object' ? '{' : '[';
  g.open.push({ kind, empty: true, named: false });
}

function end(g: GeneratorState, kind: 'object' | 'array'): void {
  const top = g.open[g.open.length - 1];
  if (top?.kind !== kind) {
    const label = kind === 'object' ? 'an object' : 'an ARRAY';
    throw jsonError(`Current context not ${label} but ${top ? top.kind.toUpperCase() : 'ROOT'}`);
  }
  g.open.pop();
  if (kind === 'array') g.out += g.pretty ? ' ]' : ']';
  else g.out += g.pretty ? (top.empty ? ' }' : `\n${indent(objectsOpen(g))}}`) : '}';
}

function scalar(g: GeneratorState, kind: Kind, text: string): void {
  beforeValue(g, kind);
  g.out += text;
}

function emit(g: GeneratorState, n: Node): void {
  switch (n.k) {
    case 'null':
      return scalar(g, 'null', 'null');
    case 'bool':
      return scalar(g, 'boolean', String(n.v));
    case 'num':
      return scalar(g, 'number', n.text);
    case 'str':
      return scalar(g, 'text', quote(n.v));
    case 'arr':
      start(g, 'array');
      for (const x of n.items) emit(g, x);
      return end(g, 'array');
    case 'obj':
      start(g, 'object');
      for (const [k, v] of n.entries) {
        writeName(g, k);
        emit(g, v);
      }
      return end(g, 'object');
  }
}

function closeAll(g: GeneratorState): void {
  while (g.open.length) end(g, g.open[g.open.length - 1]!.kind);
  g.closed = true;
}

const nullArgument = (method: string) => new ApexException('System.NullPointerException', `null argument for JSONGenerator.${method}()`);

/** Java's BigDecimal.toString: scientific once the exponent is below -6 (case jsonstream/003). */
function decimalText(d: Decimal): string {
  const digits = (d.unscaled < 0n ? -d.unscaled : d.unscaled).toString();
  const adjusted = digits.length - 1 - d.scale;
  if (d.scale <= 0 || adjusted >= -6) return d.toString();
  const sign = d.unscaled < 0n ? '-' : '';
  return `${sign}${digits[0]}${digits.length > 1 ? `.${digits.slice(1)}` : ''}E${adjusted}`;
}

/** A number as the generator writes it: a Double that is not finite goes out as a string. */
function numberText(value: Value): { kind: Kind; text: string } {
  const v = value!;
  switch (v.t) {
    case 'Double':
      return Number.isFinite(v.v) ? { kind: 'number', text: formatDouble(v.v) } : { kind: 'text', text: quote(Number.isNaN(v.v) ? 'NaN' : v.v > 0 ? 'Infinity' : '-Infinity') };
    case 'Decimal':
      return { kind: 'number', text: decimalText(v.v as Decimal) };
    default:
      return { kind: 'number', text: String((v as { v: number | bigint }).v) };
  }
}

/** What writeObject writes for a value: JSON.serialize's tree, with a Datetime as `+0000` and a top-level Map in insertion order. */
function objectNode(ctx: NativeContext, v: Value): Node {
  return withDatetimeZone('+0000', () => {
    const node = toNode(ctx, v, false);
    // JSON.serialize lists a Map's entries newest first; writeObject's top level lists them as put (case jsonstream/018).
    return node.k === 'obj' && v?.t === 'Ref' && v.v.type.name === 'Map' ? { ...node, entries: [...node.entries].reverse() } : node;
  });
}

type Writer = (g: GeneratorState, ctx: NativeContext, value: Value) => void;

/** Value writers by suffix: `writeString`, `writeStringField` and the overloads share them. */
const WRITERS: Record<string, { params: string[][]; write: Writer }> = {
  String: { params: [['String']], write: (g, _, v) => scalar(g, 'text', quote((v as { v: string }).v)) },
  Number: { params: [['Integer'], ['Long'], ['Double'], ['Decimal']], write: (g, _, v) => {
    const n = numberText(v);
    scalar(g, n.kind, n.text);
  } },
  Boolean: { params: [['Boolean']], write: (g, _, v) => scalar(g, 'boolean', String((v as { v: boolean }).v)) },
  Date: { params: [['Date']], write: (g, ctx, v) => emit(g, toNode(ctx, v, false)) },
  DateTime: { params: [['Datetime']], write: (g, ctx, v) => emit(g, toNode(ctx, v, false)) },
  Time: { params: [['Time']], write: (g, ctx, v) => emit(g, toNode(ctx, v, false)) },
  Id: { params: [['Id'], ['String']], write: (g, _, v) => scalar(g, 'text', quote((toId(v) as { v: string }).v)) },
  Blob: { params: [['Blob']], write: (g, _, v) => scalar(g, 'text', quote(Buffer.from(blobOf(v)!).toString('base64'))) },
  Object: { params: [['Object']], write: (g, ctx, v) => emit(g, objectNode(ctx, v)) },
};

export const jsonGeneratorPlugin = definePlugin({
  name: 'stdlib/json-generator',
  register(r) {
    const method = (params: string[], returns: string, impl: NativeInstanceMethod['impl']): NativeInstanceMethod => ({ params, returns, impl });
    const instance: Record<string, NativeInstanceMethod | NativeInstanceMethod[]> = {
      close: method([], 'void', (_, self) => {
        closeAll(stateOf(self));
        return null;
      }),
      getAsString: method([], 'String', (_, self) => {
        const g = stateOf(self);
        closeAll(g);
        return string(g.out);
      }),
      isClosed: method([], 'Boolean', (_, self) => boolean(stateOf(self).closed)),
      writeStartObject: method([], 'void', (_, self) => (start(writable(stateOf(self)), 'object'), null)),
      writeEndObject: method([], 'void', (_, self) => (end(writable(stateOf(self)), 'object'), null)),
      writeStartArray: method([], 'void', (_, self) => (start(writable(stateOf(self)), 'array'), null)),
      writeEndArray: method([], 'void', (_, self) => (end(writable(stateOf(self)), 'array'), null)),
      writeNull: method([], 'void', (_, self) => (scalar(writable(stateOf(self)), 'null', 'null'), null)),
      writeFieldName: method(['String'], 'void', (_, self, [name]) => {
        if (name === null || name === undefined) throw nullArgument('writeFieldName');
        writeName(writable(stateOf(self)), (name as { v: string }).v);
        return null;
      }),
      writeNullField: method(['String'], 'void', (_, self, [name]) => {
        if (name === null || name === undefined) throw nullArgument('writeNullField');
        const g = writable(stateOf(self));
        writeName(g, (name as { v: string }).v);
        scalar(g, 'null', 'null');
        return null;
      }),
    };
    for (const [suffix, { params, write }] of Object.entries(WRITERS)) {
      const value = `write${suffix}`;
      const field = `write${suffix}Field`;
      instance[value] = params.map((p) =>
        method(p, 'void', (ctx, self, [v]) => {
          if (v === null || v === undefined) throw nullArgument(value);
          write(writable(stateOf(self)), ctx, v);
          return null;
        }),
      );
      instance[field] = params.map((p) =>
        method(['String', ...p], 'void', (ctx, self, [name, v]) => {
          if (name === null || name === undefined || v === null || v === undefined) throw nullArgument(field);
          const g = writable(stateOf(self));
          writeName(g, (name as { v: string }).v);
          write(g, ctx, v);
          return null;
        }),
      );
    }
    r.defineClass(GENERATOR, { namespace: 'System', instance });
    r.defineClass('JSON', {
      namespace: 'System',
      statics: {
        createGenerator: {
          params: ['Boolean'],
          returns: GENERATOR,
          impl: (ctx, [pretty]) => ctx.newObject({ name: GENERATOR, args: [] }, { pretty: pretty?.t === 'Boolean' && pretty.v, out: '', open: [], roots: 0, closed: false } satisfies GeneratorState),
        },
      },
    });
  },
});
