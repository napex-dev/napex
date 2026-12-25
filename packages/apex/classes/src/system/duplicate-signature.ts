// System.QueueableDuplicateSignature and its Builder.

import { NotImplementedError, type ApexObject, type NativeContext, type Registry, type Value } from '@napex/apex-model';

export function defineSignatures(r: Registry): void {
  r.defineClass('QueueableDuplicateSignature', { namespace: 'System' });
  const parts = (self: Value) => ((self as { v: ApexObject }).v.native as { parts: string[] }).parts;
  const add = (type: string, apex: string) => ({
    params: [apex],
    returns: 'System.QueueableDuplicateSignature.Builder',
    impl: (ctx: NativeContext, self: Value, [v]: Value[]) => {
      if (v === null || v === undefined) throw new NotImplementedError(`QueueableDuplicateSignature.Builder.add${type} with null`, ctx.loc);
      parts(self).push(`${type}:${ctx.toString(v)}`);
      return self;
    },
  });
  r.defineClass('QueueableDuplicateSignature.Builder', {
    namespace: 'System',
    constructors: [{ params: [], impl: (_, self) => void (self.native = { parts: [] as string[] }) }],
    instance: {
      addId: add('Id', 'Id'),
      addInteger: add('Integer', 'Integer'),
      addString: add('String', 'String'),
      build: {
        params: [],
        returns: 'System.QueueableDuplicateSignature',
        impl: (ctx, self) => ctx.newObject({ name: 'System.QueueableDuplicateSignature', args: [] }, { key: parts(self).join('\n') }),
      },
    },
  });
}
