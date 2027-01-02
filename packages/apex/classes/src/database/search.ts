// SOSL: Test.setFixedSearchResults and Search.query (cases tests/Tst_Sosl, tests/Tst_SearchQueryAccessLevel); unrecorded search shapes outside a test are a gap.
import { ApexException, NotImplementedError, defineNativeClasses, stringIn, type NativeContext, type SoslSearch, type Value } from '@napex/apex-model';
import { spelledItemsOf } from '@napex/apex-values';
import { checkSearchText, find } from '@napex/org/querying';
import { orgRun } from '../apex-host/index.ts';
import { checkAccessLevel, modeOf } from './access-level.ts';

function runSearch(ctx: NativeContext, search: SoslSearch, dynamic: boolean, level?: 'system' | 'user'): Value {
  const groups = find(orgRun(ctx), ctx, search, { inTest: ctx.runningTest(), dynamic, ...(level && { level }), ask: (soql) => ctx.query(soql, search.binds ?? null) });
  return ctx.listOf('List<SObject>', groups.map((g) => g ?? ctx.listOf('SObject', [])));
}

function searchQuery(ctx: NativeContext, q: Value | undefined, ...level: Value[]): Value {
  if (q === null) throw new ApexException('System.NullPointerException', 'Argument 1 cannot be null');
  if (q?.t !== 'String') throw new NotImplementedError('Search.query of a value that is not a String', ctx.loc);
  if (level.length) checkAccessLevel(ctx, level[0], 2);
  checkSearchText(q.v);
  return runSearch(ctx, ctx.sosl(q.v), true, modeOf(level[0]));
}

export const searchClasses = defineNativeClasses({
  name: 'apex-classes/search',
  register(r) {
    r.defineSearchEngine((ctx, search) => runSearch(ctx, search, false));
    r.defineClass('Test', {
      namespace: 'System',
      statics: {
        setFixedSearchResults: {
          params: ['List<Id>'],
          returns: 'void',
          impl: (ctx, [ids]) => void (orgRun(ctx).search.fixedIds = (spelledItemsOf(ids ?? null) ?? []).flatMap((v) => stringIn(v) ?? [])),
        },
      },
    });
    r.defineClass('Search', {
      namespace: 'System',
      statics: {
        query: [
          { params: ['String'], returns: 'List<List<SObject>>', impl: (ctx, [q]) => searchQuery(ctx, q) },
          { params: ['String', 'System.AccessLevel'], returns: 'List<List<SObject>>', impl: (ctx, [q, level]) => searchQuery(ctx, q, level ?? null) },
        ],
      },
    });
  },
});
