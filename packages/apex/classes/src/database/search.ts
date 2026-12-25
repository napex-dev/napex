// SOSL: Test.setFixedSearchResults and Search.query (cases tests/Tst_Sosl); unrecorded search shapes outside a test are a gap.
import { NotImplementedError, defineNativeClasses, type NativeContext, type SoslSearch, type Value } from '@napex/apex-model';
import { find } from '@napex/org/querying';
import { orgRun } from '../apex-host/index.ts';

function runSearch(ctx: NativeContext, search: SoslSearch): Value {
  const groups = find(orgRun(ctx), ctx, search, { inTest: ctx.runningTest(), ask: (soql) => ctx.query(soql, search.binds ?? null) });
  return ctx.listOf('List<SObject>', groups.map((g) => g ?? ctx.listOf('SObject', [])));
}

export const searchClasses = defineNativeClasses({
  name: 'apex-classes/search',
  register(r) {
    r.defineSearchEngine(runSearch);
    r.defineClass('Test', {
      namespace: 'System',
      statics: {
        setFixedSearchResults: {
          params: ['List<Id>'],
          returns: 'void',
          impl: (_ctx, [ids]) => {
            const items = _ctx.items(ids ?? null) ?? [];
            orgRun(_ctx).search.fixedIds = items.flatMap((v) => (v?.t === 'String' ? [v.v] : []));
          },
        },
      },
    });
    r.defineClass('Search', {
      namespace: 'System',
      statics: {
        query: {
          params: ['String'],
          returns: 'List<List<SObject>>',
          impl: (ctx, [q]) => {
            if (q?.t !== 'String') throw new NotImplementedError('Search.query of null', ctx.loc);
            return runSearch(ctx, ctx.sosl(q.v));
          },
        },
      },
    });
  },
});
