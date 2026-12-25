// ApexPages.StandardSetController over a list of records or a query locator (case tests/Tst_StandardSetController): the records a page shows, paging and the selection.

import { ApexException, NotImplementedError, boolean, defineNativeClasses, integer, sobjectOf, string, type NativeContext, type Value } from '@napex/apex-model';
import { dml } from '../database/dml-call.ts';
import { pageValue } from './visualforce.ts';

type State = { records: Value[]; queried: boolean; pageSize: number; page: number; selected: Value[] };

const stateOf = (self: Value): State => (self as { v: { native: State } }).v.native;
const DEFAULT_PAGE_SIZE = 20;
const NO_FILTER = '000000000000000AAA';

const pages = (s: State): number => Math.max(1, Math.ceil(s.records.length / s.pageSize));

function recordList(ctx: NativeContext, rows: Value[]): Value {
  const names = new Set(rows.map((r) => (r?.t === 'Ref' ? sobjectOf(r.v)?.describe.name : undefined)));
  const type = names.size === 1 && [...names][0] !== undefined ? [...names][0]! : 'SObject';
  return ctx.listOf(type, rows);
}

function paging(ctx: NativeContext, s: State, what: string): void {
  if (!s.queried) throw new NotImplementedError(`StandardSetController.${what} on records that no query returned`, ctx.loc);
}

const isQueried = (rows: Value[]): boolean => rows.every((r) => r?.t === 'Ref' && sobjectOf(r.v)?.queried !== undefined);

export const standardSetControllerClasses = defineNativeClasses({
  name: 'apex-classes/standard-set-controller',
  register(r) {
    const start = (records: Value[]): State => ({ records, queried: isQueried(records), pageSize: DEFAULT_PAGE_SIZE, page: 1, selected: [] });
    const move = (to: (s: State) => number) => ({
      params: [],
      returns: 'void',
      impl: (ctx: NativeContext, self: Value) => {
        const s = stateOf(self);
        paging(ctx, s, 'paging');
        s.page = to(s);
        return null;
      },
    });
    r.defineClass('ApexPages.StandardSetController', {
      namespace: 'System',
      constructors: [
        {
          params: ['List<SObject>'],
          impl: (ctx, self, [records]) => {
            if (records === null || records === undefined) throw new ApexException('System.NullPointerException', 'Argument 1 cannot be null');
            self.native = start([...ctx.items(records)!]);
          },
        },
        {
          params: ['Database.QueryLocator'],
          impl: (ctx, self, [locator]) => {
            if (locator === null || locator === undefined) throw new ApexException('System.NullPointerException', 'Argument 1 cannot be null');
            const rows = (locator as { v: { native: { rows: Value } } }).v.native.rows;
            self.native = start([...ctx.items(rows)!]);
          },
        },
      ],
      instance: {
        getRecords: { params: [], returns: 'List<SObject>', impl: (ctx, self) => {
            const s = stateOf(self);
            const from = (s.page - 1) * s.pageSize;
            return recordList(ctx, s.records.slice(from, from + s.pageSize));
          } },
        getResultSize: { params: [], returns: 'Integer', impl: (_, self) => integer(stateOf(self).records.length) },
        getPageNumber: { params: [], returns: 'Integer', impl: (_, self) => integer(stateOf(self).page) },
        getPageSize: { params: [], returns: 'Integer', impl: (_, self) => integer(stateOf(self).pageSize) },
        getHasNext: { params: [], returns: 'Boolean', impl: (_, self) => boolean(stateOf(self).page < pages(stateOf(self))) },
        getHasPrevious: { params: [], returns: 'Boolean', impl: (_, self) => boolean(stateOf(self).page > 1) },
        getFilterId: { params: [], returns: 'String', impl: () => string(NO_FILTER) },
        setPageSize: { params: ['Integer'], returns: 'void', impl: (ctx, self, [n]) => {
            const s = stateOf(self);
            if (n?.t !== 'Integer') throw new NotImplementedError('StandardSetController.setPageSize with a null size', ctx.loc);
            paging(ctx, s, 'setPageSize');
            s.pageSize = Math.max(1, n.v);
            s.page = 1;
            return null;
          } },
        setPageNumber: { params: ['Integer'], returns: 'void', impl: (ctx, self, [n]) => {
            const s = stateOf(self);
            if (n?.t !== 'Integer') throw new NotImplementedError('StandardSetController.setPageNumber with a null number', ctx.loc);
            paging(ctx, s, 'setPageNumber');
            s.page = n.v >= 1 && n.v <= pages(s) ? n.v : 1;
            return null;
          } },
        next: move((s) => Math.min(s.page + 1, pages(s))),
        previous: move((s) => Math.max(s.page - 1, 1)),
        first: move(() => 1),
        last: move((s) => pages(s)),
        getSelected: { params: [], returns: 'List<SObject>', impl: (ctx, self) => recordList(ctx, stateOf(self).selected) },
        setSelected: { params: ['List<SObject>'], returns: 'void', impl: (ctx, self, [records]) => {
            if (records === null || records === undefined) throw new NotImplementedError('StandardSetController.setSelected with a null list', ctx.loc);
            stateOf(self).selected = [...ctx.items(records)!];
            return null;
          } },
        cancel: { params: [], returns: 'PageReference', impl: (ctx) => pageValue(ctx, '/home/home.jsp') },
        save: { params: [], returns: 'PageReference', impl: (ctx, self) => {
            const list = recordList(ctx, stateOf(self).records);
            const results = dml(ctx, 'update', list, false);
            if (results.some((r) => r.errors.length)) throw new NotImplementedError('StandardSetController.save() of a record the org refuses', ctx.loc);
            return pageValue(ctx, '/home/home.jsp');
          } },
      },
    });
  },
});
