// JSON.deserialize into the Database result types (case dml/243): `success`, `id`, `errors` and each type's own Id keys.

import { NotImplementedError, type ApexType, type NativeContext, type Value } from '@napex/plugin-api';
import type { RowError, RowResult } from './order-of-execution/index.ts';
import { resultValue, type ResultState } from './database-results.ts';
import type { Node } from './json.ts';

const KINDS: Record<string, ResultState['kind']> = {
  'database.saveresult': 'SaveResult',
  'database.upsertresult': 'UpsertResult',
  'database.deleteresult': 'DeleteResult',
  'database.undeleteresult': 'UndeleteResult',
  'database.mergeresult': 'MergeResult',
  'database.leadconvertresult': 'LeadConvertResult',
  'database.emptyrecyclebinresult': 'EmptyRecycleBinResult',
};

/** The types whose getErrors() is null when the JSON had no `errors`; the others give an empty list (case dml/243). */
const NULL_ERRORS = new Set<ResultState['kind']>(['UndeleteResult', 'MergeResult', 'EmptyRecycleBinResult']);

const ID_KEYS = ['leadid', 'accountid', 'contactid', 'opportunityid', 'relatedpersonaccountid'];
const LIST_KEYS = ['mergedrecordids', 'updatedrelatedids'];

/** The result a Database result type reads from a JSON object; undefined when the type is not one. */
export function deserializeDatabaseResult(ctx: NativeContext, n: Node, type: ApexType): Value | undefined {
  const lower = type.name.toLowerCase();
  const kind = KINDS[lower.startsWith('database.') ? lower : `database.${lower}`];
  if (!kind) return undefined;
  if (n.k !== 'obj') throw new NotImplementedError(`JSON.deserialize of a ${n.k} into ${type.name}`, ctx.loc);
  const entries = new Map(n.entries.map(([k, v]) => [k.toLowerCase(), v] as const));
  const text = (v: Node | undefined) => (v?.k === 'str' ? v.v : null);
  const row: RowResult = { id: text(entries.get('id')), errors: [] };
  const success = entries.get('success');
  if (success?.k === 'bool') row.success = success.v;
  const errors = entries.get('errors');
  if (errors?.k === 'arr') row.errors = errors.items.map((e) => errorOf(ctx, e));
  else if (NULL_ERRORS.has(kind)) row.errorsAbsent = true;
  if (kind === 'UpsertResult') row.created = entries.get('created')?.k === 'bool' && (entries.get('created') as { v: boolean }).v;
  const ids: Record<string, string | null> = {};
  for (const k of ID_KEYS) ids[k] = text(entries.get(k));
  const lists: Record<string, string[] | null> = {};
  for (const k of LIST_KEYS) {
    const v = entries.get(k);
    lists[k] = v?.k === 'arr' ? v.items.map((x) => text(x) ?? '') : null;
  }
  return resultValue(ctx, kind, row, { ids, lists });
}

export function errorOf(ctx: NativeContext, n: Node): RowError {
  if (n.k !== 'obj') throw new NotImplementedError(`JSON.deserialize of a ${n.k} into Database.Error`, ctx.loc);
  const entries = new Map(n.entries.map(([k, v]) => [k.toLowerCase(), v] as const));
  const message = entries.get('message');
  const code = entries.get('statuscode');
  const fields = entries.get('fields');
  return {
    message: message?.k === 'str' ? message.v : '',
    code: code?.k === 'str' ? code.v : '',
    fields: fields?.k === 'arr' ? fields.items.flatMap((f) => (f.k === 'str' ? [f.v] : [])) : [],
  };
}
