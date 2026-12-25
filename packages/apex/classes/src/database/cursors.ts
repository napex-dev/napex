// Query cursors (cases soql/151, 152): Database.getCursor and getPaginationCursor, with and without binds. The query runs once, when the cursor is made; a fetch reads a slice of its rows and counts as a query (cases limits/018, tests/Tst_CursorLimits).

import { boundMap, queryText } from './database-results.ts';
import { ApexException, NotImplementedError, defineNativeClasses, integer, type NativeContext, type Value } from '@napex/apex-model';
import { checkAccessLevel, withAccessLevels } from './access-level.ts';
import { immutableCopy } from '@napex/apex-values';
import { countCursor, countCursorFetch, uncountedQuery } from '@napex/org/records';
import { orgRun } from '../apex-host/index.ts';

interface CursorState {
  rows: Value[];
}

const rowsOf = (self: Value): Value[] => ((self as { v: { native: CursorState } }).v.native).rows;

function whole(ctx: NativeContext, v: Value | undefined, what: string): number {
  if (v === null || v === undefined) throw new NotImplementedError(`a null ${what} of a cursor fetch`, ctx.loc);
  if (v.t !== 'Integer') throw new NotImplementedError(`a ${what} of a cursor fetch that is no Integer`, ctx.loc);
  return v.v;
}

function slice(ctx: NativeContext, self: Value, start: Value | undefined, count: Value | undefined): { rows: Value[]; end: number } {
  const [from, size] = [whole(ctx, start, 'position'), whole(ctx, count, 'size')];
  const held = rowsOf(self);
  if (from < 0) throw new ApexException('System.InvalidParameterValueException', `Start position cannot be a negative value: ${from}`);
  if (size < 0) throw new ApexException('System.InvalidParameterValueException', `Fetch size cannot be a negative value: ${size}`);
  if (from + size > held.length) throw new ApexException('System.InvalidParameterValueException', `Fetch beyond bound detected: ${from + size}`);
  return { rows: held.slice(from, from + size), end: from + size };
}

function fetched(ctx: NativeContext, rows: Value[]): Value {
  const list = ctx.listOf('SObject', rows);
  countCursorFetch(orgRun(ctx), list, ctx.loc);
  return list;
}

export const cursorsClasses = defineNativeClasses({
  name: 'apex-classes/cursors',
  register(r) {
    const made = (ctx: NativeContext, type: string, result: Value): Value => {
      const items = (result as { v: { native?: { items?: Value[] } } } | null)?.v.native?.items;
      if (!items) throw new NotImplementedError('a cursor over a query result that is no list', ctx.loc);
      countCursor(orgRun(ctx), items.length, type === 'Database.PaginationCursor', ctx.loc);
      return ctx.newObject({ name: type, args: [] }, { rows: items } satisfies CursorState);
    };
    const withBinds = (ctx: NativeContext, type: string, q: Value | undefined, binds: Value | undefined, level: Value | undefined): Value => {
      checkAccessLevel(ctx, level, 3);
      const text = queryText(q, 1);
      const map = boundMap(ctx, text, binds, (name) => `Key '${name}' does not exist in the bindMap`);
      return made(ctx, type, uncountedQuery(orgRun(ctx), () => ctx.query(text, map)));
    };
    const plain = (ctx: NativeContext, type: string, q: Value | undefined): Value => {
      const text = queryText(q, 1);
      return made(ctx, type, uncountedQuery(orgRun(ctx), () => ctx.query(text)));
    };
    r.defineClass('Cursor', {
      namespace: 'Database',
      copy: immutableCopy,
      instance: {
        getNumRecords: { params: [], returns: 'Integer', impl: (_: NativeContext, self: Value) => integer(rowsOf(self).length) },
        fetch: { params: ['Integer', 'Integer'], returns: 'List<SObject>', impl: (ctx: NativeContext, self: Value, [start, count]: Value[]) => fetched(ctx, slice(ctx, self, start, count).rows) },
      },
    });
    r.defineClass('PaginationCursor', {
      namespace: 'Database',
      copy: immutableCopy,
      instance: {
        getNumRecords: { params: [], returns: 'Integer', impl: (_: NativeContext, self: Value) => integer(rowsOf(self).length) },
        fetchPage: {
          params: ['Integer', 'Integer'],
          returns: 'Database.CursorFetchResult',
          impl: (ctx: NativeContext, self: Value, [start, count]: Value[]) => {
            const { rows, end } = slice(ctx, self, start, count);
            fetched(ctx, rows);
            return ctx.newObject({ name: 'Database.CursorFetchResult', args: [] }, { rows, next: end < rowsOf(self).length ? end : 0 });
          },
        },
      },
    });
    r.defineClass('CursorFetchResult', {
      namespace: 'Database',
      instance: {
        getRecords: { params: [], returns: 'List<SObject>', impl: (ctx: NativeContext, self: Value) => ctx.listOf('SObject', rowsOf(self)) },
        getNextIndex: { params: [], returns: 'Integer', impl: (_: NativeContext, self: Value) => integer(((self as { v: { native: { next: number } } }).v.native).next) },
      },
    });
    r.defineClass('Database', {
      statics: withAccessLevels({
        getCursor: [{ params: ['String'], returns: 'Database.Cursor', impl: (ctx, [q]) => plain(ctx, 'Database.Cursor', q) }],
        getPaginationCursor: [{ params: ['String'], returns: 'Database.PaginationCursor', impl: (ctx, [q]) => plain(ctx, 'Database.PaginationCursor', q) }],
        getCursorWithBinds: [{ params: ['String', 'Map<String,Object>', 'System.AccessLevel'], returns: 'Database.Cursor', impl: (ctx, [q, b, level]) => withBinds(ctx, 'Database.Cursor', q, b, level) }],
        getPaginationCursorWithBinds: [
          { params: ['String', 'Map<String,Object>', 'System.AccessLevel'], returns: 'Database.PaginationCursor', impl: (ctx, [q, b, level]) => withBinds(ctx, 'Database.PaginationCursor', q, b, level) },
        ],
      }),
    });
  },
});
