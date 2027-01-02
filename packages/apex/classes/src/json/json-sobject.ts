// JSON.deserialize into SObjects (cases json/007, 009, 015-019): fields, parent records, polymorphic parents, child QueryResults.

import {
  ApexException,
  NotImplementedError,
  fieldValue,
  findChildRelationship,
  findField,
  findRelationship,
  newSObject,
  ref,
  setField,
  setParent,
  sobjectOf,
  type NativeContext,
  type SObjectDescribe,
  type Value,
} from '@napex/apex-model';
import { jsonError } from '@napex/apex-values';
import { readSObjectField, type ReadValue, type RowPlace } from './json-sobject-field.ts';
import type { Node } from '@napex/apex-values';

export type { ReadValue };
type Obj = Extract<Node, { k: 'obj' }>;

const TYPED: RowPlace = { tree: false, polymorphic: false, refusedAs: 'field' };
const TREE: RowPlace = { ...TYPED, tree: true };

function parentPlace({ tree, polymorphic: within, refusedAs }: RowPlace, polymorphic: boolean): RowPlace {
  if (polymorphic) return { tree: true, polymorphic, ...(!tree && refusedAs === 'field' && { refusedAs: 'nothing' as const }) };
  return { tree, polymorphic, ...(!within && refusedAs && { refusedAs: 'unknown' as const }) };
}

const childPlace = ({ tree, refusedAs }: RowPlace): RowPlace => ({ tree, polymorphic: false, ...(refusedAs === 'field' && { refusedAs }) });

const rowFailed = () => jsonError("Json Deserialization failed on token 'null' and has left off in the middle of parsing a row. Will go to end of row to begin parsing the next row");
const unknownParent = () => jsonError('Cannot deserialize instance of <unknown> from null value null or request may be missing a required field');

function blobFieldError(ctx: NativeContext, key: string, v: Node): ApexException {
  const found = v.k === 'str' ? `VALUE_STRING value ${v.v}` : v.k === 'obj' ? 'START_OBJECT value {' : undefined;
  if (!found) throw new NotImplementedError(`JSON.deserialize of ${v.k === 'arr' ? 'an array' : `a ${v.k}`} into a Blob field`, ctx.loc);
  if (!v.lead) throw new NotImplementedError('a Blob field refusal at an unknown place in the JSON', ctx.loc);
  const { ch, i, src } = v.lead;
  if (src[i + 1] !== '"') throw new NotImplementedError('a Blob field refusal for a member written after spaces', ctx.loc);
  const column = ch === '{' ? i + 2 : i + 1;
  return jsonError(`Cannot deserialize instance of base64 from ${found} or request may be missing a required field at [line:1, column:${column}]`);
}

function inlined(describe: SObjectDescribe, entries: [string, Node][]): [string, Node][] {
  return entries.flatMap(([k, v]): [string, Node][] =>
    k !== 'attributes' && v.k === 'obj' && !findField(describe, k) && !findRelationship(describe, k) && !findChildRelationship(describe, k) ? inlined(describe, v.entries) : [[k, v]],
  );
}

export function deserializeSObject(ctx: NativeContext, n: Node, sobject: string, strict: boolean, read: ReadValue, row: RowPlace = TYPED): Value {
  if (n.k !== 'obj') throw rowFailed();
  const describe = ctx.sobject(sobject)!;
  const obj = newSObject(describe);
  const s = sobjectOf(obj)!;
  s.hashOrder = true;
  for (const [k, v] of strict || row.polymorphic ? n.entries : inlined(describe, n.entries)) {
    if (k === 'attributes') continue;
    const field = findField(describe, k);
    if (field) {
      if (field.type === 'base64' && v.k !== 'null') throw blobFieldError(ctx, k, v);
      const value = readSObjectField(ctx, v, field, strict, read, row);
      setField(s, field, field.type === 'id' ? value : fieldValue(describe, field, value));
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
      if (!targets.some((t) => t.toLowerCase() === parentType!.toLowerCase())) continue;
      setParent(s, lookup, deserializeSObject(ctx, v, parentType!, strict, read, parentPlace(row, targets.length > 1)));
      continue;
    }
    const child = findChildRelationship(describe, k);
    if (child) {
      const key = child.relationshipName!.toLowerCase();
      const result = queryResult(ctx, v, child.childSObject, strict, read, childPlace(row));
      s.children.set(key, { name: child.relationshipName!, value: result.list });
      if (!result.done) (s.incompleteChildren ??= new Map()).set(key, undefined);
      continue;
    }
    if (row.polymorphic) throw unknownParent();
    if (strict) throw jsonError(`No such column '${k}' on sobject of type ${describe.name}`);
  }
  return ref(obj);
}

export function deserializeNamedSObject(ctx: NativeContext, n: Node, strict: boolean, read: ReadValue): Value {
  if (n.k !== 'obj') throw rowFailed();
  const named = typeNamed(n);
  if (!named || !ctx.sobject(named)) throw jsonError('Nested object for polymorphic foreign key must have an attributes field before any other fields.');
  return deserializeSObject(ctx, n, named, strict, read, TREE);
}

function typeNamed(n: Obj): string | undefined {
  const attributes = n.entries.find(([k]) => k === 'attributes')?.[1];
  const type = attributes?.k === 'obj' ? attributes.entries.find(([k]) => k === 'type')?.[1] : undefined;
  return type?.k === 'str' ? type.v : undefined;
}

function queryResult(ctx: NativeContext, v: Node, childType: string, strict: boolean, read: ReadValue, row: RowPlace): { list: Value; done: boolean } {
  if (v.k === 'null') return { list: null, done: true };
  if (v.k !== 'obj') throw jsonError("QueryResult must start with '{'");
  let done = false;
  let counted = false;
  let records: Node[] | undefined;
  for (const [key, value] of v.entries) {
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
  for (const r of records ?? []) {
    const record = deserializeSObject(ctx, r, childType, strict, read, row);
    if (counted) ctx.call(list, 'add', [record]);
  }
  return { list, done };
}
