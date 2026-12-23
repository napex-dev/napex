// SOQL FORMAT(field) alias and toLabel(field) alias: a column of its own holding the value as written for the user (cases tests/Tst_SoqlFormat, soql/251). FORMAT is recorded for en_US and the corporate currency USD.

import { NotImplementedError, findField, setField, string, type FieldDescribe, type NativeContext, type QuerySelect, type SObjectDescribe, type SObjectState, type Value } from '@napex/plugin-api';
import { storedFieldValue } from './formula.ts';
import type { StoredRecord } from './org-store.ts';
import { labelOf } from './soql-label.ts';

const isFormatted = (sel: QuerySelect): sel is Extract<QuerySelect, { kind: 'field' }> & { alias: string } => sel.kind === 'field' && !!(sel.format || sel.toLabel) && !!sel.alias && sel.path.length === 1;

/** The describe a record of the query has: the object's, with a text field for each such alias, so `get('alias')` reads it. */
export function withFormatColumns(d: SObjectDescribe, select: readonly QuerySelect[]): SObjectDescribe {
  const columns = select.filter(isFormatted).map((sel) => ({ name: sel.alias, label: sel.alias, type: 'string' }) as FieldDescribe);
  return columns.length ? { ...d, fields: [...d.fields, ...columns] } : d;
}

/** Fills the column of an aliased FORMAT or toLabel select; false for any other select, which the engine reads itself. */
export function setFormatColumn(ctx: NativeContext, s: SObjectState, d: SObjectDescribe, r: StoredRecord, sel: QuerySelect): boolean {
  if (!isFormatted(sel)) return false;
  const source = findField(d, sel.path[0]!);
  if (!source) throw new NotImplementedError(`SOQL on ${d.name}.${sel.path[0]}, which the schema does not list`, ctx.loc);
  const column = findField(s.describe, sel.alias)!;
  s.queried!.add(column.name.toLowerCase());
  const value = storedFieldValue(ctx, r, source);
  const text = sel.format ? formatColumn(ctx, source, value) : labelOf(source, value);
  if (text !== null) setField(s, column, text);
  return true;
}

/** `FORMAT(f)` of a stored value as text. Another locale or currency, and a datetime or time, are Gaps: no recording says how they read. */
export function formatColumn(ctx: NativeContext, f: FieldDescribe, v: Value): Value {
  if (v === null) return null;
  if (ctx.user().locale !== 'en_US') throw new NotImplementedError(`FORMAT() in the locale ${ctx.user().locale}`, ctx.loc);
  const group = (whole: string) => whole.replace(/\B(?=(\d{3})+$)/g, ',');
  const number = (text: string) => {
    const [whole = '', fraction] = text.replace('-', '').split('.');
    return `${text.startsWith('-') ? '-' : ''}${group(whole)}${fraction !== undefined ? `.${fraction}` : ''}`;
  };
  switch (f.type) {
    case 'currency':
      if ((ctx.user().currency ?? 'USD') !== 'USD') throw new NotImplementedError(`FORMAT() of a currency in ${ctx.user().currency}`, ctx.loc);
      return string(`$${number(ctx.toString(v))}`);
    case 'double':
    case 'int':
    case 'percent':
      return string(number(ctx.toString(v)));
    case 'date': {
      const m = /^(\d{4})-(\d\d)-(\d\d)/.exec(ctx.toString(v));
      return string(m ? `${Number(m[2])}/${Number(m[3])}/${m[1]}` : ctx.toString(v));
    }
    case 'datetime':
    case 'time':
      throw new NotImplementedError(`FORMAT() of a ${f.type} field`, ctx.loc);
    default:
      return string(ctx.toString(v));
  }
}
