// The Database overloads that take an AccessLevel, for DML, DML by Id and query locators (cases dml/033-038, soql/073, tests/Tst_AccessLevelDatabase).
import { boundMap, queryText, resultValue } from './database-results.ts';
import { ApexException, NotImplementedError, defineNativeClasses, string, type NativeContext, type Value } from '@napex/apex-model';
import { accessFlag, checkAccessLevel, withAccessLevels } from './access-level.ts';
import { isLimited } from './query-engine.ts';
import { countDml, locatorOfResult, locatorQuery } from '@napex/org/records';
import { orgRun } from '../apex-host/index.ts';
import { OPS, RESULT, allOrNone, dml, dmlOptions } from './dml-call.ts';
import { type SaveOptions, type Verb, recordNamedById } from '@napex/org/saving';
import { spelledItemsOf } from '@napex/apex-values';

type Impl = (ctx: NativeContext, args: Value[]) => Value;
const AL = 'System.AccessLevel';

function recordOfId(ctx: NativeContext, id: Value | undefined): Value {
  if (id === null || id === undefined) {
    countDml(orgRun(ctx), 1, ctx.loc);
    throw new ApexException('System.ListException', 'DML statement found null SObject at position 0');
  }
  if (id.t !== 'String') throw new NotImplementedError('Database.delete of a value that is no Id', ctx.loc);
  return { t: 'Ref', v: recordNamedById(orgRun(ctx), id, (prefix) => ctx.sobjectByKeyPrefix(prefix), ctx.loc) };
}

function recordsOfIds(ctx: NativeContext, ids: Value | undefined): Value {
  if (ids === null || ids === undefined) throw new ApexException('System.NullPointerException', 'SObject passed into Delete was null.');
  const items = spelledItemsOf(ids) ?? [];
  const list = ctx.construct({ name: 'List', args: [{ name: 'SObject', args: [] }] }, []);
  items.forEach((id, i) => {
    if (id === null) throw new ApexException('System.ListException', `DML statement found null SObject at position ${i}`);
    ctx.call(list, 'add', [recordOfId(ctx, id)]);
  });
  return list;
}

function overloads(op: Verb): { params: string[]; returns: string; impl: Impl }[] {
  const kind = RESULT[op]!;
  const one = (ctx: NativeContext, v: Value | undefined, all: boolean, options?: SaveOptions) => resultValue(ctx, kind, dml(ctx, op, v ?? null, all, options)[0]!);
  const many = (ctx: NativeContext, v: Value | undefined, all: boolean, options?: SaveOptions) => ctx.listOf(`Database.${kind}`, dml(ctx, op, v ?? null, all, options).map((res) => resultValue(ctx, kind, res)));
  const nullRecord = (v: Value | undefined): void => {
    if (op === 'upsert' && (v === null || v === undefined)) throw new ApexException('System.NullPointerException', 'Attempted to upsert a null list');
  };
  const list: { params: string[]; returns: string; impl: Impl }[] = [
    { params: ['SObject', 'Boolean', AL], returns: `Database.${kind}`, impl: (ctx, [v, all, level]) => { const flag = accessFlag(ctx, all, op, level, 3); nullRecord(v); return one(ctx, v, flag); } },
    { params: ['List<SObject>', 'Boolean', AL], returns: `List<Database.${kind}>`, impl: (ctx, [v, all, level]) => { const flag = accessFlag(ctx, all, op, level, 3); nullRecord(v); return many(ctx, v, flag); } },
  ];
  list.push(
    { params: ['SObject', AL], returns: `Database.${kind}`, impl: (ctx, [v, level]) => { checkAccessLevel(ctx, level, 2); nullRecord(v); return one(ctx, v, true); } },
    { params: ['List<SObject>', AL], returns: `List<Database.${kind}>`, impl: (ctx, [v, level]) => { checkAccessLevel(ctx, level, 2); nullRecord(v); return many(ctx, v, true); } },
  );
  if (op === 'delete') {
    list.push(
      { params: ['Id'], returns: `Database.${kind}`, impl: (ctx, [id]) => one(ctx, recordOfId(ctx, id), true) },
      { params: ['Id', 'Boolean'], returns: `Database.${kind}`, impl: (ctx, [id, all]) => one(ctx, recordOfId(ctx, id), allOrNone(all, op)) },
      { params: ['Id', 'Boolean', AL], returns: `Database.${kind}`, impl: (ctx, [id, all, level]) => { const flag = accessFlag(ctx, all, op, level, 3); return one(ctx, recordOfId(ctx, id), flag); } },
      { params: ['Id', AL], returns: `Database.${kind}`, impl: (ctx, [id, level]) => { checkAccessLevel(ctx, level, 2); return one(ctx, recordOfId(ctx, id), true); } },
      { params: ['List<Id>'], returns: `List<Database.${kind}>`, impl: (ctx, [ids]) => many(ctx, recordsOfIds(ctx, ids), true) },
      { params: ['List<Id>', 'Boolean'], returns: `List<Database.${kind}>`, impl: (ctx, [ids, all]) => { const flag = allOrNone(all, op); return many(ctx, recordsOfIds(ctx, ids), flag); } },
      { params: ['List<Id>', 'Boolean', AL], returns: `List<Database.${kind}>`, impl: (ctx, [ids, all, level]) => { const flag = accessFlag(ctx, all, op, level, 3); return many(ctx, recordsOfIds(ctx, ids), flag); } },
      { params: ['List<Id>', AL], returns: `List<Database.${kind}>`, impl: (ctx, [ids, level]) => { checkAccessLevel(ctx, level, 2); return many(ctx, recordsOfIds(ctx, ids), true); } },
    );
  }
  if (op === 'insert' || op === 'update') {
    list.push(
      { params: ['SObject', 'Database.DmlOptions', AL], returns: `Database.${kind}`, impl: (ctx, [v, o, level]) => { checkAccessLevel(ctx, level, 3); const given = dmlOptions(o); return one(ctx, v, given.allOrNone, given.options); } },
      { params: ['List<SObject>', 'Database.DmlOptions', AL], returns: `List<Database.${kind}>`, impl: (ctx, [v, o, level]) => { checkAccessLevel(ctx, level, 3); const given = dmlOptions(o); return many(ctx, v, given.allOrNone, given.options); } },
    );
  }
  return list;
}

export const databaseAccessClasses = defineNativeClasses({
  name: 'apex-classes/database-access',
  register(r) {
    const locator = (ctx: NativeContext, rows: Value, query?: string) => ctx.newObject({ name: 'Database.QueryLocator', args: [] }, { rows, query });
    type Positioned = { rows: Value; query?: string; pos?: number };
    const state = (self: Value) => (self as { v: { native: Positioned } }).v.native;
    const items = (self: Value): Value[] => ((state(self).rows as { v: { native: { items: Value[] } } }).v.native.items);
    r.defineClass('QueryLocatorIterator', {
      namespace: 'Database',
      instance: {
        hasNext: { params: [], returns: 'Boolean', impl: (_: NativeContext, self: Value) => ({ t: 'Boolean' as const, v: (state(self).pos ?? 0) < items(self).length }) },
        next: {
          params: [],
          returns: 'SObject',
          impl: (_: NativeContext, self: Value) => {
            const at = state(self).pos ?? 0;
            if (at >= items(self).length) throw new ApexException('System.NoSuchElementException', 'Iterator has no more elements');
            state(self).pos = at + 1;
            return items(self)[at]!;
          },
        },
      },
    });
    r.defineClass('QueryLocator', {
      namespace: 'Database',
      instance: {
        iterator: { params: [], returns: 'Database.QueryLocatorIterator', impl: (ctx: NativeContext, self: Value) => ctx.newObject({ name: 'Database.QueryLocatorIterator', args: [] }, state(self)) },
        getQuery: {
          params: [],
          returns: 'String',
          impl: (ctx: NativeContext, self: Value) => {
            const query = ((self as { v: { native: { query?: string } } }).v.native).query;
            if (query === undefined) throw new NotImplementedError('getQuery of a QueryLocator made from a list', ctx.loc);
            return string(query);
          },
        },
      },
    });
    r.defineClass('Database', {
      statics: withAccessLevels({
        ...Object.fromEntries(OPS.map((op) => [op, overloads(op)])),
        getQueryLocator: [
          { params: ['String'], returns: 'Database.QueryLocator', impl: (ctx, [q]) => locator(ctx, locatorQuery(orgRun(ctx), () => ctx.query(queryText(q, 1)), isLimited, ctx.loc), queryText(q, 1)) },
          { params: ['List<SObject>'], returns: 'Database.QueryLocator', impl: (ctx, [rows]) => locator(ctx, locatorOfResult(orgRun(ctx), rows, ctx.loc)) },
          { params: ['String', AL], returns: 'Database.QueryLocator', impl: (ctx, [q, level]) => { checkAccessLevel(ctx, level, 2); return locator(ctx, locatorQuery(orgRun(ctx), () => ctx.query(queryText(q, 1)), isLimited, ctx.loc), queryText(q, 1)); } },
        ],
        getQueryLocatorWithBinds: [
          {
            params: ['String', 'Map<String,Object>', AL],
            returns: 'Database.QueryLocator',
            impl: (ctx, [q, binds, level]) => {
              checkAccessLevel(ctx, level, 3);
              const text = queryText(q, 1);
              const map = boundMap(ctx, text, binds, (name) => `Variable does not exist: ${name}`);
              return locator(ctx, locatorQuery(orgRun(ctx), () => ctx.query(text, map), isLimited, ctx.loc), text);
            },
          },
        ],
      }),
    });
  },
});
