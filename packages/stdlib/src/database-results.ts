// What a Database DML or query call hands back (cases dml/*, soql/040-047): SaveResult, UpsertResult, DeleteResult,
// Database.Error and StatusCode values, and the query text and binds of the Database query methods.

import { ApexException, string, type ApexObject, type NativeContext, type Value } from '@napex/plugin-api';
import type { RowError, RowResult } from './order-of-execution/index.ts';

const STATUS_VALUES = { name: 'StatusCodes' };

export interface ResultState {
  kind: 'SaveResult' | 'UpsertResult' | 'DeleteResult' | 'UndeleteResult' | 'MergeResult' | 'LeadConvertResult' | 'EmptyRecycleBinResult';
  result: RowResult;
  /** The other Ids a result carries, by lowercase JSON key (`leadid`, `accountid`...); null when the JSON had none. */
  ids?: Record<string, string | null>;
  /** The Id lists a MergeResult carries (`mergedrecordids`, `updatedrelatedids`); null when the JSON had none. */
  lists?: Record<string, string[] | null>;
}

export const listOf = (ctx: NativeContext, type: string, items: Value[]): Value => {
  const list = ctx.construct({ name: 'List', args: [{ name: type, args: [] }] }, []);
  for (const v of items) ctx.call(list, 'add', [v]);
  return list;
};

export function resultValue(ctx: NativeContext, kind: ResultState['kind'], result: RowResult, extra: Pick<ResultState, 'ids' | 'lists'> = {}): Value {
  const native: ResultState = { kind, result, ...extra };
  return ctx.newObject({ name: `Database.${kind}`, args: [] }, native);
}

export function errorValue(ctx: NativeContext, e: RowError): Value {
  return ctx.newObject({ name: e.duplicate ? 'Database.DuplicateError' : 'Database.Error', args: [] }, e);
}

/** A StatusCode enum value: prints as its name. */
export function statusCode(ctx: NativeContext, code: string): Value {
  // One object per code, so `==` finds two of the same code equal.
  const made = ctx.runState(STATUS_VALUES, () => new Map<string, Value>());
  if (!made.has(code)) made.set(code, ctx.newObject({ name: 'StatusCode', args: [] }, { code }));
  return made.get(code)!;
}

export const succeeded = (r: RowResult) => r.success ?? r.errors.length === 0;
export const result = (self: Value) => (self as { v: ApexObject }).v.native as ResultState;
export const rowError = (self: Value) => (self as { v: ApexObject }).v.native as RowError;
export const errorsOf = (ctx: NativeContext, r: RowResult): Value => r.errorsAbsent ? null : listOf(ctx, 'Database.Error', r.errors.map((e) => errorValue(ctx, e)));
export const strings = (ctx: NativeContext, xs: string[]) => listOf(ctx, 'String', xs.map(string));

/** The SOQL string of a Database query method; null is refused as the org refuses it (case soql/046). */
export const queryText = (v: Value | undefined, arg: number): string => {
  if (v?.t !== 'String') throw new ApexException('System.NullPointerException', `Argument ${arg} cannot be null`);
  return v.v;
};

/** The binds of Database.queryWithBinds: names lowercased, as the query finds them (case soql/042). */
export const bindMap = (ctx: NativeContext, v: Value | undefined): Map<string, Value> => {
  if (v?.t !== 'Ref') throw new ApexException('System.NullPointerException', 'Argument 2 cannot be null');
  const out = new Map<string, Value>();
  const keys = ctx.call(ctx.call(v, 'keySet', []), 'iterator', []);
  while ((ctx.call(keys, 'hasNext', []) as { v: boolean }).v) {
    const k = ctx.call(keys, 'next', []);
    if (k?.t === 'String') out.set(k.v.toLowerCase(), ctx.call(v, 'get', [k]));
  }
  return out;
};
