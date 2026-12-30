// System.JSON: serialize, serializePretty, deserializeUntyped, deserialize and deserializeStrict, with Jackson's messages and format (cases json/*).
import {
  LATEST_API_VERSION,
  NotImplementedError,
  gmtDatetime,
  isoDate,
  isoTime,
  blobOf,
  temporalOf,
  defineNativeClasses,
  formatDouble,
  formatType,
  orderedFields,
  sobjectOf,
  string,
  type ApexObject,
  type JsonValue,
  type NativeContext,
  type SObjectState,
  type Value,
} from '@napex/apex-model';
import { jsonError, parse, NULL, type Node } from '@napex/apex-values';
import { typed, typeOf, untyped } from './json-typed.ts';

const API_VERSION = LATEST_API_VERSION.toFixed(1);

const str = (v: string): Node => ({ k: 'str', v, pos: 0 });
const num = (text: string): Node => ({ k: 'num', text, pos: 0 });

function isA(v: Value, name: string): v is { t: 'Ref'; v: ApexObject } {
  return v?.t === 'Ref' && v.v.type.name === name;
}

let datetimeZone: 'Z' | '+0000' = 'Z';
export function withDatetimeZone<T>(zone: 'Z' | '+0000', fn: () => T): T {
  const before = datetimeZone;
  datetimeZone = zone;
  try {
    return fn();
  } finally {
    datetimeZone = before;
  }
}

interface Walk {
  ctx: NativeContext;
  suppressNulls: boolean;
  rootMapInOrder: boolean;
  inside: Set<ApexObject>;
  step?: string;
  cycle?: Cycle;
}

export interface Cycle {
  message: string;
  through: string;
}

export const CUT: Node = { k: 'null' };

export function toNode(ctx: NativeContext, v: Value, { suppressNulls = false, rootMapInOrder = false } = {}): { node: Node; cycle?: Cycle } {
  const walk: Walk = { ctx, suppressNulls, rootMapInOrder, inside: new Set() };
  return { node: valueNode(walk, v, true), cycle: walk.cycle };
}

function shortened(text: string): string {
  return text.length > 100 ? `...${text.slice(-97)}` : text;
}

function cut(walk: Walk, obj: ApexObject, v: Value): Node {
  if (sobjectOf(obj)) throw new NotImplementedError('JSON.serialize of an SObject that holds itself', walk.ctx.loc);
  const message = `Cycle detected. Multiple references to ${shortened(walk.ctx.toString(v))}`;
  walk.cycle = { message, through: walk.step === undefined ? '' : ` (through reference chain: ${walk.step})` };
  return CUT;
}

function collect<T, R>(walk: Walk, items: readonly T[], each: (item: T, index: number) => R): R[] {
  const out: R[] = [];
  for (const [index, item] of items.entries()) {
    out.push(each(item, index));
    if (walk.cycle) break;
  }
  return out;
}

function valueNode(walk: Walk, v: Value, root = false): Node {
  if (v === null) return NULL;
  switch (v.t) {
    case 'String':
      return str(v.v);
    case 'Boolean':
      return { k: 'bool', v: v.v };
    case 'Integer':
    case 'Long':
      return num(String(v.v));
    case 'Decimal':
      return num(v.v.toString());
    case 'Double':
      return num(formatDouble(v.v));
  }
  const blob = blobOf(v);
  if (blob) return str(Buffer.from(blob).toString('base64'));
  const temporal = temporalOf(v);
  if (temporal) {
    if (temporal.kind === 'Date') return str(isoDate(temporal.key));
    if (temporal.kind === 'Time') return str(`${isoTime(temporal.key)}Z`);
    if (datetimeZone === '+0000') return str(`${gmtDatetime(temporal.key)}.${String(((temporal.key % 1000) + 1000) % 1000).padStart(3, '0')}+0000`.replace(' ', 'T'));
    return str(`${gmtDatetime(temporal.key)}.${String(((temporal.key % 1000) + 1000) % 1000).padStart(3, '0')}Z`.replace(' ', 'T'));
  }
  const obj = v.v;
  if (walk.inside.has(obj)) return cut(walk, obj, v);
  const collection = isA(v, 'List') || isA(v, 'Set') || isA(v, 'Map');
  if (!(root && collection)) walk.inside.add(obj);
  const node = objectNode(walk, v, root);
  walk.inside.delete(obj);
  return node;
}

function objectNode(walk: Walk, v: Value & { t: 'Ref' }, root: boolean): Node {
  const { ctx, suppressNulls } = walk;
  const obj = v.v;
  const own = ctx.jsonOf(obj, suppressNulls);
  if (own !== undefined) return shaped(walk, own);
  const constant = ctx.enumName(obj);
  if (constant !== undefined) return str(constant);
  if (isA(v, 'List') || isA(v, 'Set')) {
    const type = v.v.type.name === 'List' ? 'java.util.ArrayList' : 'java.util.LinkedHashSet';
    const items = collect(walk, ctx.items(v)!, (x, i) => {
      if (root) walk.step = `${type}[${i}]`;
      return valueNode(walk, x);
    });
    return { k: 'arr', items, pos: 0 };
  }
  if (isA(v, 'Map')) {
    const keys = ctx.items(ctx.call(v, 'keySet', []))!;
    const ordered = root && walk.rootMapInOrder ? keys : [...keys].reverse();
    const entries = collect(walk, ordered, (k): [string, Node] => {
      const key = keyText(ctx, k, suppressNulls);
      if (root) walk.step = `java.util.LinkedHashMap["${key}"]`;
      return [key, valueNode(walk, ctx.call(v, 'get', [k]))];
    });
    return { k: 'obj', entries, pos: 0 };
  }
  const s = sobjectOf(obj);
  if (s) return sobjectNode(walk, s);
  const fields = ctx.userFields(obj);
  if (fields) {
    const entries: [string, Node][] = [];
    for (const f of byClass(fields)) {
      if (f.transient) continue;
      const value = f.get();
      if (value === null && suppressNulls) continue;
      entries.push([f.name, valueNode(walk, value)]);
      if (walk.cycle) break;
    }
    return { k: 'obj', entries, pos: 0 };
  }
  if (isA(v, 'UserData')) {
    const fields = [...obj.fields].filter(([, value]) => !suppressNulls || value !== null);
    return { k: 'obj', entries: collect(walk, fields, ([k, value]): [string, Node] => [k, valueNode(walk, value)]), pos: 0 };
  }
  throw new NotImplementedError(`JSON.serialize of a ${formatType(obj.type)}`, ctx.loc);
}

function keyText(ctx: NativeContext, key: Value, suppressNulls: boolean): string {
  if (key?.t === 'Ref' && ctx.enumName(key.v) !== undefined) ctx.jsonOf(key.v, suppressNulls);
  return ctx.toString(key);
}

function shaped(walk: Walk, json: JsonValue): Node {
  if (json !== null && 'items' in json) return { k: 'arr', items: collect(walk, json.items, (x) => shaped(walk, x)), pos: 0 };
  if (json !== null && 'members' in json) return { k: 'obj', entries: collect(walk, json.members, ([k, x]): [string, Node] => [k, shaped(walk, x)]), pos: 0 };
  return valueNode(walk, json);
}

function byClass<T extends { name: string; declaredBy: string }>(fields: T[]): T[] {
  const classes = [...new Set(fields.map((f) => f.declaredBy))];
  const desc = (a: string, b: string) => (a < b ? 1 : a > b ? -1 : 0);
  return [...fields].sort((a, b) => classes.indexOf(a.declaredBy) - classes.indexOf(b.declaredBy) || desc(a.name, b.name));
}

function blobFieldNode(bytes: Uint8Array): Node {
  const entries: [string, Node][] = [
    ['asByteArray', str(Buffer.from(bytes).toString('base64'))],
    ['inputStream', { k: 'obj', entries: [], pos: 0 }],
    ['length', num(String(bytes.length))],
    ['maxToKeep', num(String(bytes.length + 1))],
  ];
  return { k: 'obj', entries, pos: 0 };
}

function sobjectNode(walk: Walk, s: SObjectState): Node {
  const { ctx } = walk;
  const id = s.fields.get('id')?.value;
  const attributes: [string, Node][] = [['type', str(s.describe.name)]];
  if (id?.t === 'String') attributes.push(['url', str(`/services/data/v${API_VERSION}/sobjects/${s.describe.name}/${id.v}`)]);
  const entries: [string, Node][] = [['attributes', { k: 'obj', entries: attributes, pos: 0 }]];
  for (const slot of orderedFields(s)) entries.push([slot.name, blobOf(slot.value ?? undefined) ? blobFieldNode(blobOf(slot.value ?? undefined)!) : withDatetimeZone('+0000', () => valueNode(walk, slot.value))]);
  for (const slot of s.parents.values()) entries.push([slot.name, valueNode(walk, slot.value)]);
  for (const slot of s.children.values()) {
    const rows = slot.value && (isA(slot.value, 'List') || isA(slot.value, 'Set')) ? ctx.items(slot.value)! : [];
    if (!rows.length) continue;
    const result: [string, Node][] = [['totalSize', num(String(rows.length))], ['done', { k: 'bool', v: true }], ['records', { k: 'arr', items: rows.map((x) => valueNode(walk, x)), pos: 0 }]];
    entries.push([slot.name, { k: 'obj', entries: result, pos: 0 }]);
  }
  return { k: 'obj', entries, pos: 0 };
}

export function quote(s: string): string {
  let out = '"';
  for (const ch of s) {
    const c = ch.charCodeAt(0);
    if (ch === '"') out += '\\"';
    else if (ch === '\\') out += '\\\\';
    else if (ch === '\n') out += '\\n';
    else if (ch === '\t') out += '\\t';
    else if (ch === '\r') out += '\\r';
    else if (ch === '\b') out += '\\b';
    else if (ch === '\f') out += '\\f';
    else if (c < 0x20) out += `\\u${c.toString(16).padStart(4, '0').toUpperCase()}`;
    else out += ch;
  }
  return `${out}"`;
}

function write(n: Node): string {
  switch (n.k) {
    case 'null':
      return 'null';
    case 'bool':
      return String(n.v);
    case 'num':
      return n.text;
    case 'str':
      return quote(n.v);
    case 'arr':
      return `[${n.items.map(write).join(',')}]`;
    case 'obj':
      return `{${n.entries.map(([k, v]) => `${quote(k)}:${write(v)}`).join(',')}}`;
  }
}

function writePretty(n: Node, indent: string): string {
  if (n.k === 'arr') return n.items.length ? `[ ${n.items.map((x) => writePretty(x, indent)).join(', ')} ]` : '[ ]';
  if (n.k === 'obj') {
    if (!n.entries.length) return '{ }';
    const inner = `${indent}  `;
    return `{\n${n.entries.map(([k, v]) => `${inner}${quote(k)} : ${writePretty(v, inner)}`).join(',\n')}\n${indent}}`;
  }
  return write(n);
}

export const jsonClasses = defineNativeClasses({
  name: 'apex-classes/json',
  register(r) {
    const complete = (ctx: NativeContext, v: Value, suppress: Value | undefined): Node => {
      const { node, cycle } = toNode(ctx, v, { suppressNulls: suppress?.t === 'Boolean' && suppress.v });
      if (cycle) throw jsonError(cycle.message);
      return node;
    };
    const serialize = (ctx: NativeContext, v: Value, suppress: Value | undefined) => string(write(complete(ctx, v, suppress)));
    const pretty = (ctx: NativeContext, v: Value, suppress: Value | undefined) => string(writePretty(complete(ctx, v, suppress), ''));
    r.defineClass('JSON', {
      namespace: 'System',
      statics: {
        serialize: [
          { params: ['Object'], returns: 'String', impl: (ctx, [v]) => serialize(ctx, v ?? null, undefined) },
          { params: ['Object', 'Boolean'], returns: 'String', impl: (ctx, [v, s]) => serialize(ctx, v ?? null, s) },
        ],
        serializePretty: [
          { params: ['Object'], returns: 'String', impl: (ctx, [v]) => pretty(ctx, v ?? null, undefined) },
          { params: ['Object', 'Boolean'], returns: 'String', impl: (ctx, [v, s]) => pretty(ctx, v ?? null, s) },
        ],
        deserializeUntyped: { params: ['String'], returns: 'Object', impl: (ctx, [text]) => untyped(ctx, parse(ctx, text ?? null)) },
        deserialize: { params: ['String', 'System.Type'], returns: 'Object', impl: (ctx, [text, t]) => typed(ctx, parse(ctx, text ?? null, true), typeOf(ctx, t ?? null), false) },
        deserializeStrict: { params: ['String', 'System.Type'], returns: 'Object', impl: (ctx, [text, t]) => typed(ctx, parse(ctx, text ?? null, true), typeOf(ctx, t ?? null), true) },
      },
    });
  },
});

