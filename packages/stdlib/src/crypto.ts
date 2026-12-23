// Crypto (cases crypto/*, encoding/005-009): random numbers, digests and MACs.
// Signing and encryption are not built until a run reaches them.

import { createHash, createHmac, randomBytes, randomUUID } from 'node:crypto';
import { blobArg } from './blob.ts';
import { managedIvMethods } from './crypto-managed-iv.ts';
import { ApexException, NotImplementedError, blobValue, boolean, definePlugin, integer, long, nullArgument, string, type NativeContext, type Value } from '@napex/plugin-api';


/** Node's name for a digest algorithm the org accepts (cases encoding/005, 009), or undefined. */
function digestName(name: string): string | undefined {
  const n = name.toLowerCase();
  if (n === 'md5') return 'md5';
  const sha = /^sha-?(1|224|256|384|512)$/.exec(n);
  if (sha) return `sha${sha[1]}`;
  const sha3 = /^sha3-(224|256|384|512)$/.exec(n);
  return sha3 ? `sha3-${sha3[1]}` : undefined;
}

const uuidOf = (v: Value | undefined) => (v?.t === 'Ref' && v.v.type.name === 'UUID' ? (v.v.native as { text: string }).text : undefined);
const UUID_FORMAT = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const cryptoPlugin = definePlugin({
  name: 'stdlib/crypto',
  register(r) {
    // UUID (case crypto/003): equal by text, printed in lower case.
    r.defineClass('UUID', {
      namespace: 'System',
      statics: {
        randomUUID: [{ params: [], returns: 'UUID', impl: (ctx: NativeContext) => ctx.newObject({ name: 'UUID', args: [] }, { text: randomUUID() }) }],
        fromString: [
          {
            params: ['String'],
            returns: 'UUID',
            impl: (ctx: NativeContext, [text]: Value[]) => {
              if (text?.t !== 'String' || !UUID_FORMAT.test(text.v)) throw new NotImplementedError('UUID.fromString of null or a malformed text', ctx.loc);
              return ctx.newObject({ name: 'UUID', args: [] }, { text: text.v.toLowerCase() });
            },
          },
        ],
      },
      instance: {
        toString: { params: [], returns: 'String', impl: (_: NativeContext, self: Value) => string(uuidOf(self)!) },
        equals: { params: ['Object'], returns: 'Boolean', impl: (_: NativeContext, self: Value, [o]: Value[]) => boolean(uuidOf(o) === uuidOf(self)) },
        hashCode: { params: [], returns: 'Integer', impl: (_: NativeContext, self: Value) => integer([...uuidOf(self)!].reduce((h, c) => (Math.imul(31, h) + c.charCodeAt(0)) | 0, 0)) },
      },
    });
    r.defineClass('Crypto', {
      namespace: 'System',
      statics: {
        getRandomInteger: [{ params: [], returns: 'Integer', impl: (_: NativeContext) => integer(randomBytes(4).readInt32BE()) }],
        generateDigest: [
          {
            params: ['String', 'Blob'],
            returns: 'Blob',
            impl: (_: NativeContext, [alg, data]: Value[]) => {
              if (alg === null || alg === undefined || data === null || data === undefined) throw nullArgument();
              const name = (alg as { v: string }).v;
              const node = digestName(name);
              if (!node) throw new ApexException('System.SecurityException', `${name} MessageDigest not available`);
              return blobValue(new Uint8Array(createHash(node).update(blobArg(data)).digest()));
            },
          },
        ],
        generateMac: [
          {
            params: ['String', 'Blob', 'Blob'],
            returns: 'Blob',
            impl: (_: NativeContext, [alg, data, key]: Value[]) => {
              if (alg === null || alg === undefined || data === null || data === undefined || key === null || key === undefined) throw nullArgument();
              const name = (alg as { v: string }).v;
              const m = /^hmac(.*)$/i.exec(name);
              // HmacSHA256 style names only: the dashed SHA-256 spelling is not recorded for MACs.
              const node = m && /^(md5|sha(1|224|256|384|512)|sha3-\d+)$/i.test(m[1]!) ? digestName(m[1]!) : undefined;
              if (!node) throw new ApexException('System.SecurityException', `Algorithm ${name} not available`);
              const k = blobArg(key);
              if (k.length === 0) throw new ApexException('System.SecurityException', 'Empty key');
              return blobValue(new Uint8Array(createHmac(node, k).update(blobArg(data)).digest()));
            },
          },
        ],
        generateAesKey: [
          {
            params: ['Integer'],
            returns: 'Blob',
            impl: (_: NativeContext, [size]: Value[]) => {
              if (size === null || size === undefined) throw nullArgument();
              const bits = (size as { v: number }).v;
              if (bits !== 128 && bits !== 192 && bits !== 256) {
                throw new ApexException('System.InvalidParameterValueException', 'Invalid size for AES key generation (must be 128, 192, or 256)');
              }
              return blobValue(new Uint8Array(randomBytes(bits / 8)));
            },
          },
        ],
        ...managedIvMethods,
        getRandomLong: [{ params: [], returns: 'Long', impl: (_: NativeContext) => long(randomBytes(8).readBigInt64BE()) }],
      },
    });
  },
});
