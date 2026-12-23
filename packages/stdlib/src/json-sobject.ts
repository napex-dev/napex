// JSON.deserialize into SObjects (cases json/007, 009, 015-019): fields, parent records, polymorphic parents, child QueryResults.

import {
  ApexException,
  NotImplementedError,
  Decimal,
  boolean,
  decimal,
  fieldApexType,
  fieldValue,
  findChildRelationship,
  findField,
  findRelationship,
  integer,
  idSuffix,
  newSObject,
  ref,
  setField,
  setParent,
  sobjectOf,
  string,
  type ApexType,
  type NativeContext,
  type SObjectDescribe,
  type Value,
} from '@napex/plugin-api';
import { at, jsonError } from './json-read.ts';
import type { Node } from './json.ts';

/** Reads a JSON value as an Apex type: the typed reader of json.ts. */
export type ReadValue = (ctx: NativeContext, n: Node, type: ApexType, strict: boolean) => Value;
type Obj = Extract<Node, { k: 'obj' }>;

const rowFailed = () => jsonError("Json Deserialization failed on token 'null' and has left off in the middle of parsing a row. Will go to end of row to begin parsing the next row");
const unknownParent = () => jsonError('Cannot deserialize instance of <unknown> from null value null or request may be missing a required field');

/** Where a value sits, as Jackson says it (the separator before it). */
function where(ctx: NativeContext, n: Node): string {
  if (!n.lead || n.lead.src.includes('\n')) throw new NotImplementedError('the position of a JSON value', ctx.loc);
  return at(n.lead.src, n.lead.ch === ',' ? n.lead.i - 1 : n.lead.i);
}

/**
 * The value of one field. A number or boolean is read into a String field as
 * its text, a decimal into an Integer field is cut (case json/017); the rest is the typed reader's.
 */
function readField(ctx: NativeContext, n: Node, type: string, strict: boolean, read: ReadValue): Value {
  const apex: ApexType = { name: type, args: [] };
  const lower = type.toLowerCase();
  if (lower === 'string') {
    if (n.k === 'num') return string(n.text);
    if (n.k === 'bool') return string(String(n.v));
    if (n.k === 'obj') throw jsonError(`Cannot deserialize instance of string from START_OBJECT value { or request may be missing a required field at ${where(ctx, n)}`);
    if (n.k === 'arr') throw jsonError(`Cannot deserialize instance of string from START_ARRAY value ${where(ctx, n)}`);
  }
  if (lower === 'integer') {
    if (n.k === 'num' && !/^-?\d+$/.test(n.text)) return integer(Math.trunc(Number(n.text)));
    if (n.k === 'str' && !/^-?\d+$/.test(n.v)) throw jsonError(`Cannot deserialize instance of int from VALUE_STRING value ${n.v} or request may be missing a required field at ${where(ctx, n)}`);
  }
  // A JSON number is read into a Decimal field as a double: `3` prints 3.0 (case json/022).
  if (lower === 'decimal' && n.k === 'num') return decimal(Decimal.fromDouble(Number(n.text)));
  if (lower === 'boolean' && n.k === 'str' && (n.v === 'true' || n.v === 'false')) return boolean(n.v === 'true');
  return read(ctx, n, apex, strict);
}

/**
 * A value for a Blob field of an SObject is always refused, as a string and as the object serialize writes (case json/037). Jackson names the
 * place it had read to: after the `{` of the record or after the value before this member, one past it.
 */
function blobFieldError(ctx: NativeContext, key: string, v: Node): ApexException {
  const found = v.k === 'str' ? `VALUE_STRING value ${v.v}` : v.k === 'obj' ? 'START_OBJECT value {' : undefined;
  if (!found) throw new NotImplementedError(`JSON.deserialize of ${v.k === 'arr' ? 'an array' : `a ${v.k}`} into a Blob field`, ctx.loc);
  if (!v.lead) throw new NotImplementedError('a Blob field refusal at an unknown place in the JSON', ctx.loc);
  // The value's lead is the `{` or `,` before the member's name.
  const { ch, i, src } = v.lead;
  if (src[i + 1] !== '"') throw new NotImplementedError('a Blob field refusal for a member written after spaces', ctx.loc);
  const column = ch === '{' ? i + 2 : i + 1;
  return jsonError(`Cannot deserialize instance of base64 from ${found} or request may be missing a required field at [line:1, column:${column}]`);
}

/**
 * The members of a record's JSON object with each member that names no field, parent or child list and holds an object replaced by that object's
 * members, in place (`{"CronTrigger": {...}}` reads as the record itself, later members overriding earlier ones: case json/050).
 */
function inlined(describe: SObjectDescribe, entries: [string, Node][]): [string, Node][] {
  return entries.flatMap(([k, v]): [string, Node][] =>
    k !== 'attributes' && v.k === 'obj' && !findField(describe, k) && !findRelationship(describe, k) && !findChildRelationship(describe, k) ? inlined(describe, v.entries) : [[k, v]],
  );
}

/**
 * A record from a JSON object: `attributes` skipped, unknown fields ignored
 * (strict: refused), parents and child lists built too; its fields print in
 * hash order (cases json/007, 009).
 */
export function deserializeSObject(ctx: NativeContext, n: Node, sobject: string, strict: boolean, read: ReadValue, polymorphic = false): Value {
  if (n.k !== 'obj') throw rowFailed();
  const describe = ctx.sobject(sobject)!;
  const obj = newSObject(describe);
  const s = sobjectOf(obj)!;
  s.hashOrder = true;
  for (const [k, v] of strict || polymorphic ? n.entries : inlined(describe, n.entries)) {
    if (k === 'attributes') continue;
    const field = findField(describe, k);
    if (field) {
      // JSON preserves arbitrary Id text, including foreign prefixes (json/031-032).
      if (field.type === 'id' && v.k === 'str') {
        setField(s, field, string(/^[a-zA-Z0-9]{15}$/.test(v.v) ? v.v + idSuffix(v.v) : v.v));
        continue;
      }
      if (field.type === 'base64' && v.k !== 'null') throw blobFieldError(ctx, k, v);
      setField(s, field, fieldValue(describe, field, readField(ctx, v, fieldApexType(field), strict, read)));
      continue;
    }
    const lookup = findRelationship(describe, k);
    if (lookup) {
      if (v.k === 'null') {
        setParent(s, lookup, null);
        continue;
      }
      if (v.k !== 'obj') throw jsonError(`The value provided for foreign key reference ${k} is not a nested SObject`);
      const targets = lookup.referenceTo ?? [];
      const parentType = targets.length === 1 ? targets[0]! : typeNamed(v);
      if (targets.length !== 1 && (!parentType || !ctx.sobject(parentType))) throw unknownParent();
      if (!targets.some((t) => t.toLowerCase() === parentType!.toLowerCase())) continue; // a type the lookup does not reference is dropped (case json/015)
      setParent(s, lookup, deserializeSObject(ctx, v, parentType!, strict, read, targets.length > 1));
      continue;
    }
    const child = findChildRelationship(describe, k);
    if (child) {
      const key = child.relationshipName!.toLowerCase();
      const result = queryResult(ctx, v, child.childSObject, strict, read);
      s.children.set(key, { name: child.relationshipName!, value: result.list });
      if (!result.done) (s.incompleteChildren ??= new Set()).add(key);
      continue;
    }
    if (polymorphic) throw unknownParent();
    if (strict) throw jsonError(`No such column '${k}' on sobject of type ${describe.name}`);
  }
  return ref(obj);
}

/**
 * A record read into plain `SObject`: its type is the one `attributes` names, wherever in the
 * object it stands; with none the org refuses (cases json/022, 033).
 */
export function deserializeNamedSObject(ctx: NativeContext, n: Node, strict: boolean, read: ReadValue): Value {
  if (n.k !== 'obj') throw rowFailed();
  const named = typeNamed(n);
  if (!named || !ctx.sobject(named)) throw jsonError('Nested object for polymorphic foreign key must have an attributes field before any other fields.');
  return deserializeSObject(ctx, n, named, strict, read);
}

/** The type a nested record names in its `attributes`. */
function typeNamed(n: Obj): string | undefined {
  const attributes = n.entries.find(([k]) => k === 'attributes')?.[1];
  const type = attributes?.k === 'obj' ? attributes.entries.find(([k]) => k === 'type')?.[1] : undefined;
  return type?.k === 'str' ? type.v : undefined;
}

/**
 * A child relationship's QueryResult (`{"totalSize", "done", "records"}`, case
 * json/016, 019). Records count only when `totalSize` is there, and the list can be read only when `done` is true.
 */
function queryResult(ctx: NativeContext, v: Node, childType: string, strict: boolean, read: ReadValue): { list: Value; done: boolean } {
  if (v.k === 'null') return { list: null, done: true };
  if (v.k !== 'obj') throw jsonError("QueryResult must start with '{'");
  let done = false;
  let counted = false;
  let records: Node[] | undefined;
  for (const [key, value] of v.entries) {
    // `done` and `totalSize` may be text, as a copy through JSONGenerator.writeString leaves them (case json/042).
    if (key === 'done') done = (value.k === 'bool' && value.v) || (value.k === 'str' && value.v.toLowerCase() === 'true');
    else if (key === 'totalSize') {
      if (value.k === 'str' && !/^-?\d+$/.test(value.v)) throw new NotImplementedError('a QueryResult whose totalSize is text that is no integer', ctx.loc);
      counted = true;
    }
    else if (key === 'records') {
      if (value.k !== 'arr') throw jsonError("Records must start with '['");
      records = value.items;
    } else if (key !== 'nextRecordsUrl') throw jsonError(`Invalid field in QueryResult: '${key}'`);
  }
  const list = ctx.construct({ name: 'List', args: [{ name: childType, args: [] }] }, []);
  // Every record is read, but only a counted result keeps them (cases json/018, 019).
  for (const r of records ?? []) {
    const record = deserializeSObject(ctx, r, childType, strict, read);
    if (counted) ctx.call(list, 'add', [record]);
  }
  return { list, done };
}
