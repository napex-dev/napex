// Blob values (cases encoding/*): an object of the native class Blob holding
// the bytes. Plugins that move binary data (JSON, HTTP, SObject base64
// fields) reach them through blobValue and blobOf.

import { ref, type Value } from './values.ts';

const BLOB = Symbol('Blob');

/** The native slot of a Blob. */
export interface BlobState {
  readonly [BLOB]: true;
  readonly bytes: Uint8Array;
}

/** A Blob of these bytes. */
export function blobValue(bytes: Uint8Array): Value {
  const native: BlobState = { [BLOB]: true, bytes };
  return ref({ type: { name: 'Blob', args: [] }, fields: new Map(), native });
}

/** The bytes of a Blob value, or undefined for any other value. */
export function blobOf(v: Value | undefined): Uint8Array | undefined {
  if (v?.t !== 'Ref') return undefined;
  const n = v.v.native as Partial<BlobState> | undefined;
  return n?.[BLOB] ? n.bytes : undefined;
}
