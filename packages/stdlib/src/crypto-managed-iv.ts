// Crypto.encryptWithManagedIV and decryptWithManagedIV: AES-CBC with the 16-byte initialization vector before the cipher text (case strings/092).

import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import { ApexException, NotImplementedError, blobValue, nullArgument, type NativeContext, type NativeMethod, type Value } from '@napex/plugin-api';
import { blobArg } from './blob.ts';

/** The key and the cipher of an algorithm name, which is matched with case. */
function keyAndCipher(ctx: NativeContext, algorithm: Value | undefined, key: Value | undefined): [Uint8Array, string] {
  if (algorithm?.t !== 'String' || key === null || key === undefined) throw nullArgument();
  if (algorithm.v === 'AES256-GCM') throw new NotImplementedError('Crypto with a managed IV in AES256-GCM', ctx.loc);
  const m = /^AES(128|192|256)(-CBC)?$/.exec(algorithm.v);
  if (!m) throw new ApexException('System.InvalidParameterValueException', `Invalid algorithm '${algorithm.v}'. Must be one of: AES128, AES192, AES256, AES128-CBC, AES192-CBC, AES256-CBC, or AES256-GCM.`);
  const bits = Number(m[1]);
  const bytes = blobArg(key);
  if (bytes.length !== bits / 8) throw new ApexException('System.InvalidParameterValueException', `Invalid private key. Must be ${bits / 8} bytes.`);
  return [bytes, `aes-${bits}-cbc`];
}

export const managedIvMethods: Record<string, NativeMethod> = {
  encryptWithManagedIV: {
    params: ['String', 'Blob', 'Blob'],
    returns: 'Blob',
    impl: (ctx: NativeContext, [algorithm, key, data]: Value[]) => {
      const [bytes, name] = keyAndCipher(ctx, algorithm, key);
      if (data === null || data === undefined) throw nullArgument();
      const iv = randomBytes(16);
      const cipher = createCipheriv(name, bytes, iv);
      return blobValue(new Uint8Array(Buffer.concat([iv, cipher.update(blobArg(data)), cipher.final()])));
    },
  },
  decryptWithManagedIV: {
    params: ['String', 'Blob', 'Blob'],
    returns: 'Blob',
    impl: (ctx: NativeContext, [algorithm, key, data]: Value[]) => {
      const [bytes, name] = keyAndCipher(ctx, algorithm, key);
      if (data === null || data === undefined) throw nullArgument();
      const text = blobArg(data);
      if (text.length < 16) throw new ApexException('System.InvalidParameterValueException', 'Invalid initialization vector. Must be 16 bytes.');
      try {
        const decipher = createDecipheriv(name, bytes, text.subarray(0, 16));
        return blobValue(new Uint8Array(Buffer.concat([decipher.update(text.subarray(16)), decipher.final()])));
      } catch {
        throw new ApexException('System.SecurityException', 'Given final block not properly padded. Such issues can arise if a bad key is used during decryption.');
      }
    },
  },
};
