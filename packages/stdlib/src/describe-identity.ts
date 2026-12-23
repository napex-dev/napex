// Describe objects are equal when they describe the same thing: two ChildRelationships of one relationship, two describes of one object or field (case describe/131).

import { boolean, integer, type NativeInstanceMethod, type Value } from '@napex/plugin-api';

function hash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (Math.imul(31, h) + s.charCodeAt(i)) | 0;
  return h;
}

/** `equals` and `hashCode` for a describe class, from a key naming what the object describes. `==` and map keys go through them. */
export function identityMethods(key: (self: Value) => string): { equals: NativeInstanceMethod; hashCode: NativeInstanceMethod } {
  return {
    equals: {
      params: ['Object'],
      returns: 'Boolean',
      impl: (_, self, [other]) => boolean(other?.t === 'Ref' && (self as { v: { type: { name: string } } }).v.type.name === other.v.type.name && key(self) === key(other)),
    },
    hashCode: { params: [], returns: 'Integer', impl: (_, self) => integer(hash(key(self))) },
  };
}
