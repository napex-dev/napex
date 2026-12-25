// Custom metadata types: `getAll()` and `getInstance()` on a hidden class the runtime routes to, passing the type name first (cases metadata/*).
import { CUSTOM_METADATA_CLASS, defineNativeClasses, ref, string, type NativeContext, type Value } from '@napex/apex-model';
import { readOnlyMap } from '@napex/apex-values';
import { record, records, meant, type Row } from '@napex/org/querying';
import { formulaHostOf, orgRun } from '../apex-host/index.ts';

export const metadataClasses = defineNativeClasses({
  name: 'apex-classes/metadata',
  register(r) {
    r.defineClass(CUSTOM_METADATA_CLASS, {
      namespace: 'System',
      statics: {
        getAll: [
          {
            params: ['String'],
            returns: 'Map<String,SObject>',
            impl: (ctx: NativeContext, [t]: Value[]) => {
              const { d, rows } = records(orgRun(ctx), (t as { v: string }).v);
              const named = new Map<string, Row[]>();
              for (const row of rows) named.set(row.DeveloperName as string, [...(named.get(row.DeveloperName as string) ?? []), row]);
              const entries = [...named].map(([name, of]): [Value, Value] => [string(name), ref(record(formulaHostOf(ctx), d, meant(d, of, ctx.callerNamespace(), ctx.loc)))]);
              return readOnlyMap(ctx, { name: 'String', args: [] }, { name: d.name, args: [] }, entries);
            },
          },
        ],
        getInstance: [
          {
            params: ['String', 'String'],
            returns: 'SObject',
            impl: (ctx: NativeContext, [t, key]: Value[]) => {
              const { d, rows } = records(orgRun(ctx), (t as { v: string }).v);
              if (key === null || key === undefined) return null;
              const k = (key as { v: string }).v;
              const named = rows.filter((x) => x.DeveloperName === k);
              const row = named.length ? meant(d, named, ctx.callerNamespace(), ctx.loc) : rows.find((x) => x.Id === k);
              return row ? ref(record(formulaHostOf(ctx), d, row)) : null;
            },
          },
        ],
      },
    });
  },
});
