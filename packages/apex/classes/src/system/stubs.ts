// Test.createStub and the interfaces built for stubbing and sorting: StubProvider, Callable, Comparator (cases tests/Tst_Stub*, stubs/).

import { defineNativeClasses, denotedType, type ApexObject, type NativeContext, type Value } from '@napex/apex-model';

export const stubsClasses = defineNativeClasses({
  name: 'apex-classes/stubs',
  register(r) {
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
