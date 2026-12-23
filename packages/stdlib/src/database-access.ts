// The Database overloads that take an AccessLevel (cases dml/033-038, soql/073, tests/Tst_AccessLevelDatabase):
// DML on a record, a list or Ids, with DmlOptions, and query locators with binds. The level is checked, then ignored.

import { ApexException, NotImplementedError, definePlugin, newSObject, nullPointer, setField, string, findField, type NativeContext, type Value } from '@napex/plugin-api';
import { checkAccessLevel, withAccessLevels } from './access-level.ts';
import { locatorQuery } from './limits.ts';
import { OPS, RESULT, dml, dmlOptions } from './database.ts';
import type { SaveOptions, Verb } from './order-of-execution/index.ts';
import { orgStore } from './org-store.ts';
import { FROM_ID } from './save-access.ts';
import { bindMap, listOf, queryText, resultValue } from './database-results.ts';

type Impl = (ctx: NativeContext, args: Value[]) => Value;
const AL = 'System.AccessLevel';

/** The Boolean allOrNone argument: a null one is refused as any null Boolean is (case dml/038). */
function allOrNone(v: Value | undefined): boolean {
  if (v === null || v === undefined) throw nullPointer();
  return v.t === 'Boolean' && v.v;
}

/** The record an Id names, as an SObject of its type carrying only the Id. */
function recordOfId(ctx: NativeContext, id: Value | undefined): Value {
  if (id === null || id === undefined) throw new ApexException('System.ListException', 'DML statement found null SObject at position 0');
  if (id.t !== 'String') throw new NotImplementedError('Database.delete of a value that is no Id', ctx.loc);
  const stored = orgStore(ctx).records.get(id.v);
  const describe = stored?.describe ?? ctx.sobjectByKeyPrefix(id.v.slice(0, 3));
  if (!describe) throw new NotImplementedError(`Database.delete of an Id whose object the schema lacks: ${id.v}`, ctx.loc);
  const record = newSObject(describe);
  FROM_ID.add(record);
  setField(record.native as never, findField(describe, 'Id')!, id);
  return { t: 'Ref', v: record };
}

/**
 * A list of the records the Ids in a List<Id> name. A null list never gets here: a null argument
 * picks the first overload, as the runtime does not know its static type.
 */
function recordsOfIds(ctx: NativeContext, ids: Value | undefined): Value {
  if (ids === null || ids === undefined) throw nullPointer();
  const items = (ids as { v: { native?: { items?: Value[] } } }).v.native?.items ?? [];
  const list = ctx.construct({ name: 'List', args: [{ name: 'SObject', args: [] }] }, []);
  items.forEach((id, i) => {
    if (id === null) throw new ApexException('System.ListException', `DML statement found null SObject at position ${i}`);
    ctx.call(list, 'add', [recordOfId(ctx, id)]);
  });
  return list;
}

/** Whether a list holds Ids (Strings) rather than records. */
const holdsIds = (list: Value | undefined): boolean => ((list as { v?: { native?: { items?: Value[] } } } | null)?.v?.native?.items ?? []).some((v) => v?.t === 'String');

/** The overloads of one DML method: (records, AccessLevel), (records, Boolean, AccessLevel), and with DmlOptions for insert and update. */
function overloads(op: Verb): { params: string[]; returns: string; impl: Impl }[] {
  const kind = RESULT[op]!;
  const one = (ctx: NativeContext, v: Value | undefined, all: boolean, options?: SaveOptions) => resultValue(ctx, kind, dml(ctx, op, v ?? null, all, options)[0]!);
  const many = (ctx: NativeContext, v: Value | undefined, all: boolean, options?: SaveOptions) => listOf(ctx, `Database.${kind}`, dml(ctx, op, v ?? null, all, options).map((res) => resultValue(ctx, kind, res)));
  // A null record: upsert has a message of its own (case dml/035).
  const nullRecord = (v: Value | undefined): void => {
    if (op === 'upsert' && (v === null || v === undefined)) throw new ApexException('System.NullPointerException', 'Attempted to upsert a null list');
  };
  const list: { params: string[]; returns: string; impl: Impl }[] = [
    { params: ['SObject', 'Boolean', AL], returns: `Database.${kind}`, impl: (ctx, [v, all, level]) => { checkAccessLevel(ctx, level, 3); const flag = allOrNone(all); nullRecord(v); return one(ctx, v, flag); } },
    { params: ['List<SObject>', 'Boolean', AL], returns: `List<Database.${kind}>`, impl: (ctx, [v, all, level]) => { checkAccessLevel(ctx, level, 3); const flag = allOrNone(all); nullRecord(v); return many(ctx, v, flag); } },
  ];
  // Without allOrNone: (records, AccessLevel) is allOrNone = true (case dml/045).
  list.push(
    { params: ['SObject', AL], returns: `Database.${kind}`, impl: (ctx, [v, level]) => { checkAccessLevel(ctx, level, 2); nullRecord(v); return one(ctx, v, true); } },
    { params: ['List<SObject>', AL], returns: `List<Database.${kind}>`, impl: (ctx, [v, level]) => { checkAccessLevel(ctx, level, 2); nullRecord(v); return many(ctx, v, true); } },
  );
  if (op === 'delete') {
    // List<SObject> and List<Id> are one overload to the runtime (type arguments are erased): a list of Ids is told apart by its items.
    list[1] = { params: ['List<SObject>', 'Boolean', AL], returns: `List<Database.${kind}>`, impl: (ctx, [v, all, level]) => { checkAccessLevel(ctx, level, 3); const flag = allOrNone(all); return many(ctx, holdsIds(v) ? recordsOfIds(ctx, v) : v, flag); } };
    // Delete by Id, without an AccessLevel: the Id names the record to delete (case order/001).
    list.push(
      { params: ['Id'], returns: `Database.${kind}`, impl: (ctx, [id]) => one(ctx, recordOfId(ctx, id), true) },
      { params: ['Id', 'Boolean'], returns: `Database.${kind}`, impl: (ctx, [id, all]) => one(ctx, recordOfId(ctx, id), allOrNone(all)) },
    );
    list.push(
      { params: ['Id', 'Boolean', AL], returns: `Database.${kind}`, impl: (ctx, [id, all, level]) => { checkAccessLevel(ctx, level, 3); const flag = allOrNone(all); return one(ctx, recordOfId(ctx, id), flag); } },
      { params: ['Id', AL], returns: `Database.${kind}`, impl: (ctx, [id, level]) => { checkAccessLevel(ctx, level, 2); return one(ctx, recordOfId(ctx, id), true); } },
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

/** The names a query reads as binds, outside its string literals. */
export const bindNames = (soql: string): string[] => [...soql.replace(/'(?:[^'\\]|\\.)*'/g, "''").matchAll(/:([A-Za-z_]\w*)/g)].map((m) => m[1]!);

export const databaseAccessPlugin = definePlugin({
  name: 'stdlib/database-access',
  register(r) {
    const locator = (ctx: NativeContext, rows: Value, query: string) => ctx.newObject({ name: 'Database.QueryLocator', args: [] }, { rows, query });
    // A locator hands out one position: every iterator() of it goes on from where the last stopped (case soql/153).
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
          { params: ['String', AL], returns: 'Database.QueryLocator', impl: (ctx, [q, level]) => { checkAccessLevel(ctx, level, 2); return locator(ctx, locatorQuery(ctx, () => ctx.query(queryText(q, 1))), queryText(q, 1)); } },
        ],
        // The binds of a locator are found by their exact name, unlike queryWithBinds (case soql/073).
        getQueryLocatorWithBinds: [
          {
            params: ['String', 'Map<String,Object>', AL],
            returns: 'Database.QueryLocator',
            impl: (ctx, [q, binds, level]) => {
              checkAccessLevel(ctx, level, 3);
              const text = queryText(q, 1);
              const map = bindMap(ctx, binds);
              for (const name of bindNames(text)) {
                if (!(ctx.call(binds ?? null, 'containsKey', [string(name)]) as { v: boolean }).v) throw new ApexException('System.QueryException', `Variable does not exist: ${name}`);
              }
              return locator(ctx, locatorQuery(ctx, () => ctx.query(text, map)), text);
            },
          },
        ],
      }),
    });
  },
});
