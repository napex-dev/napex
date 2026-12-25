// System.JSON: serialize, serializePretty, deserializeUntyped, deserialize and deserializeStrict, with Jackson's messages and format (cases json/*).
import {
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
import { parse, NULL, type Node } from '@napex/apex-values';
import { typed, typeOf, untyped } from './json-typed.ts';

const API_VERSION = '68.0';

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

export function toNode(ctx: NativeContext, v: Value, suppressNulls: boolean): Node {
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
  const constant = ctx.enumName(obj);
  if (constant !== undefined) return str(constant);
  if (isA(v, 'List') || isA(v, 'Set')) return { k: 'arr', items: ctx.items(v)!.map((x) => toNode(ctx, x, suppressNulls)), pos: 0 };
  if (isA(v, 'Map')) {
    const keys = ctx.items(ctx.call(v, 'keySet', []))!;
    const entries: [string, Node][] = keys.map((k) => [ctx.toString(k), toNode(ctx, ctx.call(v, 'get', [k]), suppressNulls)]);
    return { k: 'obj', entries: entries.reverse(), pos: 0 };
  }
  const s = sobjectOf(obj);
  if (s) return sobjectNode(ctx, s, suppressNulls);
  const fields = ctx.userFields(obj);
  if (fields) {
    const entries: [string, Node][] = [];
    for (const f of byClass(fields)) {
      if (f.transient) continue;
      const value = f.get();
      if (value === null && suppressNulls) continue;
      entries.push([f.name, toNode(ctx, value, suppressNulls)]);
    }
    return { k: 'obj', entries, pos: 0 };
  }
  if (isA(v, 'UserData')) {
    const fields = [...obj.fields].filter(([, value]) => !suppressNulls || value !== null);
    return { k: 'obj', entries: fields.map(([k, value]) => [k, toNode(ctx, value, suppressNulls)]), pos: 0 };
  }
  const own = ctx.jsonOf(obj, suppressNulls);
  if (own !== undefined) return shaped(ctx, own, suppressNulls);
  throw new NotImplementedError(`JSON.serialize of a ${formatType(obj.type)}`, ctx.loc);
}

function shaped(ctx: NativeContext, json: JsonValue, suppressNulls: boolean): Node {
  if (json !== null && 'items' in json) return { k: 'arr', items: json.items.map((x) => shaped(ctx, x, suppressNulls)), pos: 0 };
  if (json !== null && 'members' in json) return { k: 'obj', entries: json.members.map(([k, x]) => [k, shaped(ctx, x, suppressNulls)]), pos: 0 };
  return toNode(ctx, json, suppressNulls);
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

function sobjectNode(ctx: NativeContext, s: SObjectState, suppressNulls: boolean): Node {
  const id = s.fields.get('id')?.value;
  const attributes: [string, Node][] = [['type', str(s.describe.name)]];
  if (id?.t === 'String') attributes.push(['url', str(`/services/data/v${API_VERSION}/sobjects/${s.describe.name}/${id.v}`)]);
  const entries: [string, Node][] = [['attributes', { k: 'obj', entries: attributes, pos: 0 }]];
  for (const slot of orderedFields(s)) entries.push([slot.name, blobOf(slot.value ?? undefined) ? blobFieldNode(blobOf(slot.value ?? undefined)!) : toNode(ctx, slot.value, suppressNulls)]);
  for (const slot of s.parents.values()) entries.push([slot.name, toNode(ctx, slot.value, suppressNulls)]);
  for (const slot of s.children.values()) {
    const rows = slot.value && (isA(slot.value, 'List') || isA(slot.value, 'Set')) ? ctx.items(slot.value)! : [];
    if (!rows.length) continue;
    const result: [string, Node][] = [['totalSize', num(String(rows.length))], ['done', { k: 'bool', v: true }], ['records', { k: 'arr', items: rows.map((x) => toNode(ctx, x, suppressNulls)), pos: 0 }]];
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
    const serialize = (ctx: NativeContext, v: Value, suppress: Value | undefined) => string(write(toNode(ctx, v, suppress?.t === 'Boolean' && suppress.v)));
    const pretty = (ctx: NativeContext, v: Value, suppress: Value | undefined) => string(writePretty(toNode(ctx, v, suppress?.t === 'Boolean' && suppress.v), ''));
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

