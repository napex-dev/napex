// Blob (cases encoding/001): bytes. Blob.valueOf encodes a String as UTF-8.

import { NotImplementedError, ApexException, blobOf, blobValue, boolean, definePlugin, integer, nullArgument, string, type NativeContext, type Value } from '@napex/plugin-api';
import { immutableCopy } from './native-copy.ts';


/** The bytes of a Blob argument; null is the NullPointerException the org raises. */
export function blobArg(v: Value | undefined): Uint8Array {
  if (v === null || v === undefined) throw nullArgument();
  const b = blobOf(v);
  if (!b) throw new Error('expected a Blob argument');
  return b;
}

/** The text of UTF-8 bytes (case encoding/009); other bytes are not recorded as text. */
export function utf8Text(bytes: Uint8Array): string {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    throw new ApexException('System.StringException', 'BLOB is not a valid UTF-8 string');
  }
}

const same = (a: Uint8Array, b: Uint8Array) => a.length === b.length && a.every((x, i) => x === b[i]);

export const blobPlugin = definePlugin({
  name: 'stdlib/blob',
  register(r) {
    r.defineClass('Blob', {
      namespace: 'System',
      // A Blob is immutable: a job's copy of a field that holds one is the same bytes.
      copy: immutableCopy,
      statics: {
        valueOf: [
          {
            params: ['String'],
            returns: 'Blob',
            impl: (_: NativeContext, [s]: Value[]) => {
              if (s === null || s === undefined) throw nullArgument();
              return blobValue(new TextEncoder().encode((s as { v: string }).v));
            },
          },
        ],
        toPdf: [{ params: ['String'], returns: 'Blob', impl: (ctx: NativeContext) => { throw new NotImplementedError('Blob.toPdf', ctx.loc); } }],
      },
      instance: {
        size: { params: [], returns: 'Integer', impl: (_: NativeContext, self: Value) => integer(blobArg(self).length) },
        // `String.valueOf` and `debug` print Blob[n]; the runtime special-cases them.
        toString: { params: [], returns: 'String', impl: (_: NativeContext, self: Value) => string(utf8Text(blobArg(self))) },
        equals: { params: ['Object'], returns: 'Boolean', impl: (_: NativeContext, self: Value, [o]: Value[]) => { const b = blobOf(o); return boolean(b !== undefined && same(b, blobArg(self))); } },
        hashCode: { params: [], returns: 'Integer', impl: (_: NativeContext, self: Value) => integer(blobArg(self).reduce((h, x) => (Math.imul(31, h) + x) | 0, 1)) },
      },
    });
  },
});
