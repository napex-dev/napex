// Test.createStub and the interfaces built for stubbing and sorting: StubProvider, Callable, Comparator (cases tests/Tst_Stub*, stubs/).

import { definePlugin, denotedType, type ApexObject, type NativeContext, type Value } from '@napex/plugin-api';

export const stubsPlugin = definePlugin({
  name: 'stdlib/stubs',
  register(r) {
    // Interfaces a user class implements; Comparator<T> is read by List.sort (sort.ts).
    r.defineClass('StubProvider', { namespace: 'System' });
    r.defineClass('Callable', { namespace: 'System' });
    r.defineClass('Comparator', { namespace: 'System', typeParams: ['T'] });
    r.defineClass('Test', {
      statics: {
        createStub: {
          params: ['Type', 'StubProvider'],
          returns: 'Object',
          impl: (ctx: NativeContext, [type, provider]: Value[]) => ctx.createStub(type?.t === 'Ref' ? (denotedType(type.v as ApexObject) ?? null) : null, provider ?? null),
        },
      },
    });
  },
});
