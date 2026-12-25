// Platform Cache capacity: a put that takes a partition over it, where the org evicts, is a Gap.

import { deflateRawSync } from 'node:zlib';
import { NotImplementedError, type SourceLoc, type Value } from '@napex/apex-model';

const BYTES_PER_MB = 1024 * 1024;
const COUNTED_PER_BYTE = { org: 1, session: 2.05 };
const ENTRY_BYTES = 1000;
const NOT_HELD = new Set(['t', 'type', 'cls', 'describe']);

interface Size {
  readonly raw: number;
  packed?: number;
  readonly bytes: () => Buffer;
}

const SIZES = new WeakMap<object, Size>();

function collect(node: unknown, seen: Set<object>, parts: Buffer[]): void {
  if (typeof node === 'string') return void parts.push(Buffer.from(node));
  if (typeof node === 'number' || typeof node === 'bigint') return void parts.push(Buffer.from(String(node)));
  if (node instanceof Uint8Array) return void parts.push(Buffer.from(node));
  if (typeof node !== 'object' || node === null || seen.has(node)) return;
  seen.add(node);
  if (node instanceof Map) for (const entry of node) collect(entry, seen, parts);
  else if (node instanceof Set || Array.isArray(node)) for (const item of node) collect(item, seen, parts);
  else for (const [key, item] of Object.entries(node)) if (!NOT_HELD.has(key)) collect(item, seen, parts);
}

function sizeOfValue(value: NonNullable<Value>): Size {
  let size = SIZES.get(value);
  if (!size) {
    const bytes = () => {
      const parts: Buffer[] = [];
      collect(value, new Set(), parts);
      return Buffer.concat(parts);
    };
    SIZES.set(value, (size = { raw: bytes().length, bytes }));
  }
  return size;
}

const packedSize = (size: Size): number => (size.packed ??= deflateRawSync(size.bytes()).length);

export function refuseOverCapacity(loc: SourceLoc, kind: keyof typeof COUNTED_PER_BYTE, partition: string, megabytes: number, held: ReadonlyMap<string, Value>, key: string, value: Value): void {
  const values = [...held].flatMap(([k, v]) => (k !== key && v !== null ? [v] : []));
  if (value !== null) values.push(value);
  const sizes = values.map(sizeOfValue);
  const limit = megabytes * BYTES_PER_MB;
  const counted = (bytes: (s: Size) => number) => sizes.reduce((sum, s) => sum + (bytes(s) + ENTRY_BYTES) * COUNTED_PER_BYTE[kind], 0);
  if (counted((s) => s.raw) <= limit) return;
  if (counted(packedSize) <= limit) return;
  throw new NotImplementedError(`a Platform Cache put that takes partition ${partition} over its capacity of ${megabytes} MB, where the org evicts values`, loc);
}
