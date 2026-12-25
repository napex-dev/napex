// Blob values (cases encoding/*): objects of the native class Blob holding the bytes, which native classes reach through blobValue and blobOf.
import { ref, type Value } from './values.ts';

const BLOB = Symbol('Blob');

export interface BlobState {
  readonly [BLOB]: true;
  readonly bytes: Uint8Array;
}

export function blobValue(bytes: Uint8Array): Value {
  const native: BlobState = { [BLOB]: true, bytes };
  return ref({ type: { name: 'Blob', args: [] }, fields: new Map(), native });
}

export const unreadScalar = (t: 'String' | 'Integer', refuse: () => never): Value =>
  ({
    t,
    get v() {
      return refuse();
    },
  }) as Value;

export function unreadBlob(refuse: () => never): Value {
  const native: BlobState = {
    [BLOB]: true,
    get bytes(): Uint8Array {
      return refuse();
    },
  };
  return ref({ type: { name: 'Blob', args: [] }, fields: new Map(), native });
}

export function blobOf(v: Value | undefined): Uint8Array | undefined {
  if (v?.t !== 'Ref') return undefined;
  const n = v.v.native as Partial<BlobState> | undefined;
  return n?.[BLOB] ? n.bytes : undefined;
}
