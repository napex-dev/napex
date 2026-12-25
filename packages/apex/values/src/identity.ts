// Object identity for native classes that do not define equality: `equals` is `==` on the same object, `hashCode` is stable per object.

import type { ApexObject, Value } from '@napex/apex-model';
import { boolean, integer } from '@napex/apex-model';

const hashes = new WeakMap<ApexObject, number>();
let next = 0x1f3a5c7;

export const identityMethods = {
  equals: {
    params: ['Object'],
    returns: 'Boolean',
    impl: (_ctx: unknown, self: Value, args: Value[]) => boolean(self !== null && args[0] != null && args[0].t === 'Ref' && (self as { v: ApexObject }).v === args[0].v),
  },
  hashCode: {
    params: [],
    returns: 'Integer',
    impl: (_ctx: unknown, self: Value) => {
      const obj = (self as { v: ApexObject }).v;
      if (!hashes.has(obj)) hashes.set(obj, (next = (Math.imul(next, 1103515245) + 12345) | 0));
      return integer(hashes.get(obj)!);
    },
  },
};
