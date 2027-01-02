// SOQL Id comparison: the 18-character form of an Id, and the refusal of a literal that is no Id (case soql/079).

import { ApexException, NotImplementedError, idSuffix, sobjectOf, type FieldDescribe, type QueryCondition, type Value } from '@napex/apex-model';
import type { Asking } from '../querier.ts';

type Compare = Pick<Extract<QueryCondition, { kind: 'compare' }>, 'op' | 'value' | 'literal'>;

export function isIdCompare(c: Compare): c is Compare & { value: Value[] | Extract<Value, { t: 'String' }> } {
  if (!['=', '!=', 'in', 'not in'].includes(c.op)) return false;
  return Array.isArray(c.value) || c.value?.t === 'String';
}

export function idOf(v: Value, literal: boolean): string | null {
  if (v?.t === 'Ref' && sobjectOf(v.v)) {
    const id = sobjectOf(v.v)!.fields.get('id')?.value;
    return id?.t === 'String' ? idOf(id, false) : null;
  }
  if (v?.t !== 'String') return null;
  if (/^[0-9A-Za-z]{18}$/.test(v.v)) return v.v;
  if (/^[0-9A-Za-z]{15}$/.test(v.v)) return v.v + idSuffix(v.v);
  if (literal) throw new ApexException('System.QueryException', `invalid ID field: ${v.v}`);
  return null;
}

function checkIdLiterals(c: Compare): void {
  if (isIdCompare(c)) for (const x of Array.isArray(c.value) ? c.value : [c.value]) if (x !== null) idOf(x, !!c.literal);
}

export function idMatch(c: Compare & { value: Value | Value[] }, stored: Value): boolean {
  let ids = IDS.get(c);
  if (!ids) IDS.set(c, (ids = new Set((Array.isArray(c.value) ? c.value : [c.value]).map((x) => (x === null ? null : (idOf(x, !!c.literal) ?? ''))))));
  const hit = stored === null ? ids.has(null) : stored.t === 'String' && ids.has(stored.v);
  return c.op === '=' || c.op === 'in' ? hit : !hit;
}

const IDS = new WeakMap<object, Set<string | null>>();

function checkBindTypes(c: Compare, field: FieldDescribe | undefined): void {
  if (Array.isArray(c.value) || c.value?.t !== 'Ref') return;
  const record = sobjectOf(c.value.v);
  const column = field?.type === 'id' || field?.type === 'reference' ? 'Id' : field?.type === 'string' ? 'String' : undefined;
  if (record && column) throw new ApexException('System.QueryException', `Invalid bind expression type of ${record.describe.name} for column of type ${column}`);
}

const NOT_TEXT = new Set(['boolean', 'int', 'long', 'double', 'currency', 'percent', 'date', 'datetime', 'time']);

function checkLike(at: Asking, c: Extract<QueryCondition, { kind: 'compare' }>, field: FieldDescribe | undefined): void {
  if (c.op !== 'like' || !field) return;
  if (isIdField(field)) throw new ApexException('System.QueryException', 'invalid operator on id field');
  if (NOT_TEXT.has(field.type)) throw new ApexException('System.QueryException', 'like operator only valid on string field');
  const type = c.elementType ?? (Array.isArray(c.value) ? undefined : c.value?.t);
  if (!type || /^(system\.)?(string|id)$/i.test(type)) return;
  const shown = /^(system\.)?object$/i.test(type) ? 'ANY' : /^(system\.)?integer$/i.test(type) ? 'Integer' : at.sobject(type)?.name;
  if (!shown) throw new NotImplementedError('a LIKE pattern that is not text', at.loc);
  throw new ApexException('System.QueryException', `Invalid bind expression type of ${shown} for column of type String`);
}

export const isIdField = (f: FieldDescribe | undefined): boolean => f?.type === 'id' || f?.type === 'reference';

function checkTemporalLiteral(c: Extract<QueryCondition, { kind: 'compare' }>, f: FieldDescribe | undefined): void {
  if (!f || !c.temporalLiteral || (f.type !== 'date' && f.type !== 'datetime') || f.type === c.temporalLiteral) return;
  const type = f.type === 'date' ? 'date' : 'dateTime';
  throw new ApexException('System.QueryException', `value of filter criterion for field '${f.name}' must be of type ${type} and should not be enclosed in quotes`);
}

export function checkWhereIds(at: Asking, c: QueryCondition, fieldAt: (path: readonly string[]) => FieldDescribe | undefined): void {
  if (c.kind === 'not') return checkWhereIds(at, c.item, fieldAt);
  if (c.kind !== 'compare') return c.items.forEach((x) => checkWhereIds(at, x, fieldAt));
  if (c.fn) return;
  checkTemporalLiteral(c, fieldAt(c.path));
  checkBindTypes(c, fieldAt(c.path));
  checkLike(at, c, fieldAt(c.path));
  if (isIdField(fieldAt(c.path))) checkIdLiterals(c);
}
