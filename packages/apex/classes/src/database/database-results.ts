// What Database DML and query calls hand back: results, Database.Error, StatusCode, and the query text and binds (cases dml/*, soql/040-047).
import { ApexException, NotImplementedError, boolean, string, type ApexObject, type JsonValue, type NativeContext, type Value } from '@napex/apex-model';
import type { RowError, RowResult } from '@napex/org/saving';
import { bindNames } from '@napex/org/querying';

const STATUS_VALUES = { name: 'StatusCodes' };

export interface ResultState {
  kind: 'SaveResult' | 'UpsertResult' | 'DeleteResult' | 'UndeleteResult' | 'MergeResult' | 'LeadConvertResult' | 'EmptyRecycleBinResult';
  result: RowResult;
  ids?: Record<string, string | null>;
  lists?: Record<string, string[] | null>;
}


export function resultValue(ctx: NativeContext, kind: ResultState['kind'], result: RowResult, extra: Pick<ResultState, 'ids' | 'lists'> = {}): Value {
  const native: ResultState = { kind, result, ...extra };
  return ctx.newObject({ name: `Database.${kind}`, args: [] }, native);
}

export function errorValue(ctx: NativeContext, e: RowError): Value {
  return ctx.newObject({ name: e.duplicate ? 'Database.DuplicateError' : 'Database.Error', args: [] }, e);
}

export function statusCode(ctx: NativeContext, code: string): Value {
  const made = ctx.runState(STATUS_VALUES, () => new Map<string, Value>());
  if (!made.has(code)) made.set(code, ctx.newObject({ name: 'StatusCode', args: [] }, { code }));
  return made.get(code)!;
}

export const succeeded = (r: RowResult) => r.success ?? r.errors.length === 0;
export const result = (self: Value) => (self as { v: ApexObject }).v.native as ResultState;
export const rowError = (self: Value) => (self as { v: ApexObject }).v.native as RowError;
export const errorsOf = (ctx: NativeContext, r: RowResult): Value => r.errorsAbsent ? null : ctx.listOf('Database.Error', r.errors.map((e) => errorValue(ctx, e)));
export const strings = (ctx: NativeContext, xs: string[]) => ctx.listOf('String', xs.map(string));

export const queryText = (v: Value | undefined, arg: number): string => {
  if (v?.t !== 'String') throw new ApexException('System.NullPointerException', `Argument ${arg} cannot be null`);
  return v.v;
};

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

export const RESULT_MEMBERS = {
  getId: { params: [], returns: 'Id', impl: (_: NativeContext, self: Value) => { const id = result(self).result.id; return id === null ? null : string(id); } },
  isSuccess: { params: [], returns: 'Boolean', impl: (_: NativeContext, self: Value) => boolean(succeeded(result(self).result)) },
  getErrors: { params: [], returns: 'List<Database.Error>', impl: (ctx: NativeContext, self: Value) => errorsOf(ctx, result(self).result) },
};

export function boundMap(ctx: NativeContext, text: string, binds: Value | undefined, unbound: (name: string) => string): Map<string, Value> {
  const map = bindMap(ctx, binds);
  for (const name of bindNames(text)) {
    if (!(ctx.call(binds ?? null, 'containsKey', [string(name)]) as { v: boolean }).v) throw new ApexException('System.QueryException', unbound(name));
  }
  return map;
}

export function errorJson(ctx: NativeContext, e: RowError): JsonValue {
  if (e.duplicate) throw new NotImplementedError('JSON.serialize of a Database.DuplicateError', ctx.loc);
  return { members: [['statusCode', string(e.code)], ['message', string(e.message)], ['fields', { items: e.fields.map(string) }]] };
}

export function resultJson(ctx: NativeContext, self: ApexObject): JsonValue {
  const state = self.native as ResultState;
  const r = state.result;
  const ids = (xs: string[] | null | undefined): JsonValue => (xs ? { items: xs.map(string) } : null);
  type Member = [string, JsonValue];
  const errors: Member = ['errors', { items: r.errors.map((e) => errorJson(ctx, e)) }];
  const success: Member = ['success', boolean(succeeded(r))];
  const id: Member[] = r.id === null ? [] : [['id', string(r.id)]];
  switch (state.kind) {
    case 'SaveResult':
    case 'DeleteResult':
      return { members: [...id, success, errors] };
    case 'UpsertResult':
      return { members: [...id, success, errors, ['created', boolean(r.created === true)]] };
    case 'UndeleteResult':
      return { members: [...id, success, ...(r.errors.length ? [errors] : [])] };
    case 'EmptyRecycleBinResult':
      return { members: [...id, success, ...(r.errorsAbsent ? [] : [errors])] };
    case 'MergeResult':
      return {
        members: [
          r.errorsAbsent ? ['errors', null] : errors,
          ['id', r.id === null || r.id === undefined ? null : string(r.id)],
          ['mergedRecordIds', ids(state.lists?.mergedrecordids)],
          success,
          ['updatedRelatedIds', ids(state.lists?.updatedrelatedids)],
        ],
      };
    case 'LeadConvertResult': {
      const found = ['accountid', 'contactid', 'leadid', 'opportunityid', 'relatedpersonaccountid'].flatMap((key): Member[] => {
        const value = state.ids?.[key];
        return value ? [[key, string(value)]] : [];
      });
      return { members: [...found, success, errors] };
    }
  }
}
