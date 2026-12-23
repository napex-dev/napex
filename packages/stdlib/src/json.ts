// System.JSON (cases json/*): serialize, serializePretty, deserializeUntyped,
// deserialize and deserializeStrict. The org's JSON is Jackson's: its error
// messages and pretty format are Jackson's too.

import {
  ApexException,
  NotImplementedError,
  gmtDatetime,
  isoDate,
  isoTime,
  blobOf,
  temporalOf,
  definePlugin,
  formatDouble,
  formatType,
  orderedFields,
  sobjectOf,
  string,
  type ApexObject,
  type NativeContext,
  type SObjectState,
  type Value,
} from '@napex/plugin-api';
import { addressMembers, isAddress, isLocation, locationMembers } from './address.ts';
import { changeEventHeaderNode } from './change-event-header.ts';
import { dmlOptionsMembers } from './json-dml-options.ts';
import { deployMembers } from './metadata-deploy.ts';
import { parse } from './json-read.ts';
import { resultNode } from './json-result-nodes.ts';
import { fieldSetMemberJson } from './describe-fieldsets.ts';
import { typed, typeOf, untyped } from './json-typed.ts';

/** The API version in an SObject's `attributes.url` (case json/003): the scratch org's. */
const API_VERSION = '68.0';

// ---------- Serializing ----------

/** A JSON tree: what serializing builds and parsing gives. Numbers keep their text. */
export type Node = (
  | { k: 'null' }
  | { k: 'bool'; v: boolean }
  | { k: 'num'; text: string; pos: number }
  | { k: 'str'; v: string; pos: number }
  | { k: 'arr'; items: Node[]; pos: number; fail?: ApexException }
  | { k: 'obj'; entries: [string, Node][]; pos: number; fail?: ApexException }
) & {
  /** The separator the parser read just before this value (`{`, `[` or `,`), where a shape error is located. Not on the root. */
  lead?: { ch: string; i: number; src: string };
};

export const NULL: Node = { k: 'null' };
const str = (v: string): Node => ({ k: 'str', v, pos: 0 });
const num = (text: string): Node => ({ k: 'num', text, pos: 0 });

function isA(v: Value, name: string): v is { t: 'Ref'; v: ApexObject } {
  return v?.t === 'Ref' && v.v.type.name === name;
}

/** Elements of a List or Set, in iteration order. */
function elements(ctx: NativeContext, v: Value): Value[] {
  const out: Value[] = [];
  const it = ctx.call(v, 'iterator', []);
  while ((ctx.call(it, 'hasNext', []) as { v: boolean }).v) out.push(ctx.call(it, 'next', []));
  return out;
}

/** How a Datetime is written: JSON.serialize's `Z`, or the `+0000` JSONGenerator.writeObject gives (case jsonstream/018). */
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
  if (isA(v, 'List') || isA(v, 'Set')) return { k: 'arr', items: elements(ctx, v).map((x) => toNode(ctx, x, suppressNulls)), pos: 0 };
  if (isA(v, 'Map')) {
    // Reverse insertion order (cases json/001, 010).
    const keys = elements(ctx, ctx.call(v, 'keySet', []));
    const entries: [string, Node][] = keys.map((k) => [ctx.toString(k), toNode(ctx, ctx.call(v, 'get', [k]), suppressNulls)]);
    return { k: 'obj', entries: entries.reverse(), pos: 0 };
  }
  const s = sobjectOf(obj);
  if (s) return sobjectNode(ctx, s, suppressNulls);
  const fields = ctx.userFields(obj);
  if (fields) {
    // Superclass fields first, each class's in reverse alphabetical order (cases json/002, 011).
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
  const deployed = deployMembers(obj);
  if (deployed) return { k: 'obj', entries: deployed.filter(([, value]) => !suppressNulls || value !== null).map(([k, value]) => [k, toNode(ctx, value, suppressNulls)]), pos: 0 };
  const options = dmlOptionsMembers(obj);
  if (options) return { k: 'obj', entries: options.filter(([, value]) => !suppressNulls || value !== null).map(([k, value]) => [k, toNode(ctx, value, suppressNulls)]), pos: 0 };
  const header = changeEventHeaderNode(ctx, v, (x) => toNode(ctx, x, suppressNulls));
  if (header) return header;
  if (isAddress(v)) return { k: 'obj', entries: addressMembers(v).map(([k, x]) => [k, toNode(ctx, x, suppressNulls)]), pos: 0 };
  const result = resultNode(ctx, v);
  if (result) return result;
  const member = fieldSetMemberJson(ctx, v);
  if (member) return { k: 'obj', entries: member.map(([k, x]) => [k, typeof x === 'boolean' ? { k: 'bool', v: x } : str(x)]), pos: 0 };
  if (isA(v, 'UUID')) return str((obj.native as { text: string }).text);
  if (isLocation(v)) return { k: 'obj', entries: locationMembers(v).map(([k, x]) => [k, toNode(ctx, x, suppressNulls)]), pos: 0 };
  const unsupported = UNSUPPORTED_IN_JSON[obj.type.name];
  if (unsupported) throw new ApexException('System.JSONException', unsupported);
  throw new NotImplementedError(`JSON.serialize of a ${formatType(obj.type)}`, ctx.loc);
}

/** Native classes the org refuses to serialize, by type name, with its message (cases url/004, timezone/004, version/001, json/041). */
const UNSUPPORTED_IN_JSON: Record<string, string> = {
  SObjectField: 'Apex Type unsupported in JSON: Schema.SObjectField',
  SObjectType: 'Apex Type unsupported in JSON: Schema.SObjectType',
  Url: 'Type unsupported in JSON: common.apex.methods.ApexUrl$URIImpl',
  TimeZone: 'Type unsupported in JSON: sun.util.calendar.ZoneInfo',
  Version: 'Apex Type unsupported in JSON: System.Version',
};

/** userFields in serializing order: superclass first, each class's fields by name, descending. */
function byClass<T extends { name: string; declaredBy: string }>(fields: T[]): T[] {
  const classes = [...new Set(fields.map((f) => f.declaredBy))];
  const desc = (a: string, b: string) => (a < b ? 1 : a > b ? -1 : 0);
  return [...fields].sort((a, b) => classes.indexOf(a.declaredBy) - classes.indexOf(b.declaredBy) || desc(a.name, b.name));
}

/** A Blob field of an SObject is written as an object, not as its base64 text (case json/037). */
function blobFieldNode(bytes: Uint8Array): Node {
  const entries: [string, Node][] = [
    ['asByteArray', str(Buffer.from(bytes).toString('base64'))],
    ['inputStream', { k: 'obj', entries: [], pos: 0 }],
    ['length', num(String(bytes.length))],
    ['maxToKeep', num(String(bytes.length + 1))],
  ];
  return { k: 'obj', entries, pos: 0 };
}

/**
 * `{"attributes":{"type":"Account"},"Name":"x"}`: fields in the order set, then
 * parents; `url` once the record has an Id. Nulls stay, whatever suppressNulls
 * says (case json/003).
 */
function sobjectNode(ctx: NativeContext, s: SObjectState, suppressNulls: boolean): Node {
  const id = s.fields.get('id')?.value;
  const attributes: [string, Node][] = [['type', str(s.describe.name)]];
  if (id?.t === 'String') attributes.push(['url', str(`/services/data/v${API_VERSION}/sobjects/${s.describe.name}/${id.v}`)]);
  const entries: [string, Node][] = [['attributes', { k: 'obj', entries: attributes, pos: 0 }]];
  for (const slot of orderedFields(s)) entries.push([slot.name, blobOf(slot.value ?? undefined) ? blobFieldNode(blobOf(slot.value ?? undefined)!) : toNode(ctx, slot.value, suppressNulls)]);
  for (const slot of s.parents.values()) entries.push([slot.name, toNode(ctx, slot.value, suppressNulls)]);
  // Child rows are a query result; a subquery with no rows is left out (case json/039).
  for (const slot of s.children.values()) {
    const rows = slot.value && (isA(slot.value, 'List') || isA(slot.value, 'Set')) ? elements(ctx, slot.value) : [];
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

/** Jackson's default pretty printer: objects one entry a line, arrays on one line (case json/010). */
function writePretty(n: Node, indent: string): string {
  if (n.k === 'arr') return n.items.length ? `[ ${n.items.map((x) => writePretty(x, indent)).join(', ')} ]` : '[ ]';
  if (n.k === 'obj') {
    if (!n.entries.length) return '{ }';
    const inner = `${indent}  `;
    return `{\n${n.entries.map(([k, v]) => `${inner}${quote(k)} : ${writePretty(v, inner)}`).join(',\n')}\n${indent}}`;
  }
  return write(n);
}

// ---------- Parsing ----------

export const jsonPlugin = definePlugin({
  name: 'stdlib/json',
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

