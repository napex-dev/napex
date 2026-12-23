// SOQL Id comparison: a WHERE on an Id or lookup field takes 15- or 18-character Ids, case-sensitive; a literal that is no Id is refused (case soql/079).

import { ApexException, idSuffix, sobjectOf, type FieldDescribe, type QueryCondition, type Value } from '@napex/plugin-api';

type Compare = Pick<Extract<QueryCondition, { kind: 'compare' }>, 'op' | 'value' | 'literal'>;

/** Whether `idMatch` answers the condition: `=`, `!=`, IN or NOT IN, with a text and not null. */
export function isIdCompare(c: Compare): c is Compare & { value: Value[] | Extract<Value, { t: 'String' }> } {
  if (!['=', '!=', 'in', 'not in'].includes(c.op)) return false;
  return Array.isArray(c.value) || c.value?.t === 'String';
}

/** The 18-character form of an Id text; a literal that is not an Id is `invalid ID field`, a bind that is not one matches nothing. */
function idOf(v: Value, literal: boolean): string | null {
  // A record in a list of IN stands for its Id (case soql/092).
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

/** The org refuses an Id literal that is no Id before it reads a row. */
export function checkIdLiterals(c: Compare): void {
  if (isIdCompare(c)) for (const x of Array.isArray(c.value) ? c.value : [c.value]) if (x !== null) idOf(x, !!c.literal);
}

/** An Id field's stored value against the condition's Ids. */
export function idMatch(c: Compare & { value: Value | Value[] }, stored: Value): boolean {
  let ids = IDS.get(c);
  if (!ids) IDS.set(c, (ids = new Set((Array.isArray(c.value) ? c.value : [c.value]).filter((x) => x !== null).map((x) => idOf(x, !!c.literal)))));
  const hit = stored?.t === 'String' && ids.has(stored.v);
  return c.op === '=' || c.op === 'in' ? hit : !hit;
}

/** The Ids of a condition, read once: each run of a query makes its conditions anew. */
const IDS = new WeakMap<object, Set<string | null>>();

/** The org refuses a record as the single bind of a comparison with an Id or String column, before it reads a row (cases soql/092, soql/093). */
export function checkBindTypes(c: Compare, field: FieldDescribe | undefined): void {
  if (Array.isArray(c.value) || c.value?.t !== 'Ref') return;
  const record = sobjectOf(c.value.v);
  const column = field?.type === 'id' || field?.type === 'reference' ? 'Id' : field?.type === 'string' ? 'String' : undefined;
  if (record && column) throw new ApexException('System.QueryException', `Invalid bind expression type of ${record.describe.name} for column of type ${column}`);
}

export const isIdField = (f: FieldDescribe | undefined): boolean => f?.type === 'id' || f?.type === 'reference';

/** A date literal for a datetime field, or a datetime literal for a date field, is refused (case soql/246). */
function checkTemporalLiteral(c: Extract<QueryCondition, { kind: 'compare' }>, f: FieldDescribe | undefined): void {
  if (!f || !c.temporalLiteral || (f.type !== 'date' && f.type !== 'datetime') || f.type === c.temporalLiteral) return;
  const type = f.type === 'date' ? 'date' : 'dateTime';
  throw new ApexException('System.QueryException', `value of filter criterion for field '${f.name}' must be of type ${type} and should not be enclosed in quotes`);
}

/** Checks the bind types and Id literals of every comparison in a WHERE; `fieldAt` finds the field a path ends at. */
export function checkWhereIds(c: QueryCondition, fieldAt: (path: readonly string[]) => FieldDescribe | undefined): void {
  if (c.kind === 'not') return checkWhereIds(c.item, fieldAt);
  if (c.kind !== 'compare') return c.items.forEach((x) => checkWhereIds(x, fieldAt));
  if (c.fn) return;
  checkTemporalLiteral(c, fieldAt(c.path));
  checkBindTypes(c, fieldAt(c.path));
  if (isIdField(fieldAt(c.path))) checkIdLiterals(c);
}
