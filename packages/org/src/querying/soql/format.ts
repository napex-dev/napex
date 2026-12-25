// SOQL FORMAT(field) alias and toLabel(field) alias: a column of its own holding the value as written for the user (cases tests/Tst_SoqlFormat, soql/251). FORMAT is recorded for en_US and the corporate currency USD.

import { NotImplementedError, findField, setField, string, type FieldDescribe, type QuerySelect, type SObjectDescribe, type SObjectState, type Value } from '@napex/apex-model';
import { storedFieldValue } from '../../formulas/index.ts';
import type { Asking } from '../querier.ts';
import { runningLocale, type StoredRecord } from '../../records/index.ts';
import { labelOf } from './label.ts';

const isFormatted = (sel: QuerySelect): sel is Extract<QuerySelect, { kind: 'field' }> & { alias: string } => sel.kind === 'field' && !!(sel.format || sel.toLabel) && !!sel.alias && sel.path.length === 1;

export function withFormatColumns(d: SObjectDescribe, select: readonly QuerySelect[]): SObjectDescribe {
  const columns = select.filter(isFormatted).map((sel) => ({ name: sel.alias, label: sel.alias, type: 'string' }) as FieldDescribe);
  return columns.length ? { ...d, fields: [...d.fields, ...columns] } : d;
}

export function setFormatColumn(at: Asking, s: SObjectState, d: SObjectDescribe, r: StoredRecord, sel: QuerySelect): boolean {
  if (!isFormatted(sel)) return false;
  const source = findField(d, sel.path[0]!);
  if (!source) throw new NotImplementedError(`SOQL on ${d.name}.${sel.path[0]}, which the schema does not list`, at.loc, 'project-data');
  const column = findField(s.describe, sel.alias)!;
  s.queried!.add(column.name.toLowerCase());
  const value = storedFieldValue(at.formulas, r, source);
  const text = sel.format ? formatColumn(at, source, value) : labelOf(source, value);
  if (text !== null) setField(s, column, text);
  return true;
}

function formatColumn(at: Asking, f: FieldDescribe, v: Value): Value {
  if (v === null) return null;
  const locale = runningLocale(at.run, at.loc);
  if (locale !== 'en_US') throw new NotImplementedError(`FORMAT() in the locale ${locale}`, at.loc);
  const group = (whole: string) => whole.replace(/\B(?=(\d{3})+$)/g, ',');
  const number = (text: string) => {
    const [whole = '', fraction] = text.replace('-', '').split('.');
    return `${text.startsWith('-') ? '-' : ''}${group(whole)}${fraction !== undefined ? `.${fraction}` : ''}`;
  };
  switch (f.type) {
    case 'currency':
      if ((at.run.host.user().currency ?? 'USD') !== 'USD') throw new NotImplementedError(`FORMAT() of a currency in ${at.run.host.user().currency}`, at.loc);
      return string(`$${number(at.run.host.textOf(v))}`);
    case 'double':
    case 'int':
    case 'percent':
      return string(number(at.run.host.textOf(v)));
    case 'date': {
      const m = /^(\d{4})-(\d\d)-(\d\d)/.exec(at.run.host.textOf(v));
      return string(m ? `${Number(m[2])}/${Number(m[3])}/${m[1]}` : at.run.host.textOf(v));
    }
    case 'datetime':
    case 'time':
      throw new NotImplementedError(`FORMAT() of a ${f.type} field`, at.loc);
    default:
      return string(at.run.host.textOf(v));
  }
}
