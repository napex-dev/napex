// Describe objects are equal when they describe the same thing: two ChildRelationships of one relationship, two describes of one object or field (case describe/131).

import { boolean, integer, type NativeInstanceMethod, type Value, javaHash } from '@napex/apex-model';

export function identityMethods(key: (self: Value) => string): { equals: NativeInstanceMethod; hashCode: NativeInstanceMethod } {
  return {
    equals: {
      params: ['Object'],
      returns: 'Boolean',
      impl: (_, self, [other]) => boolean(other?.t === 'Ref' && (self as { v: { type: { name: string } } }).v.type.name === other.v.type.name && key(self) === key(other)),
    },
    hashCode: { params: [], returns: 'Integer', impl: (_, self) => integer(javaHash(key(self))) },
  };
}
