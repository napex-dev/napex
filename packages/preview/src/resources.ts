// The bytes of a static resource's URL: a file, a file in an unpacked folder, or a file inside a zip kept zipped.

import { readFileSync, statSync } from 'node:fs';
import { resolve, sep } from 'node:path';
import { inflateRawSync } from 'node:zlib';
import type { StaticResource } from './facts.ts';

export function resourceBytes(resource: StaticResource, inside: string): Buffer | undefined {
  try {
    if (resource.folder) {
      const file = resolve(resource.path, inside);
      return file.startsWith(resolve(resource.path) + sep) && statSync(file).isFile() ? readFileSync(file) : undefined;
    }
    return inside ? unzipped(readFileSync(resource.path), inside) : readFileSync(resource.path);
  } catch {
    return undefined;
  }
}

/** One entry of a zip archive, found through its central directory (stored or deflated, below 4 GB). */
function unzipped(zip: Buffer, name: string): Buffer | undefined {
  const end = zip.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  if (end < 0) return undefined;
  let at = zip.readUInt32LE(end + 16);
  for (let i = zip.readUInt16LE(end + 10); i > 0; i--) {
    const nameLength = zip.readUInt16LE(at + 28);
    if (zip.toString('utf8', at + 46, at + 46 + nameLength) === name) {
      const local = zip.readUInt32LE(at + 42);
      const start = local + 30 + zip.readUInt16LE(local + 26) + zip.readUInt16LE(local + 28);
      const data = zip.subarray(start, start + zip.readUInt32LE(at + 20));
      return zip.readUInt16LE(at + 10) === 8 ? inflateRawSync(data) : data;
    }
    at += 46 + nameLength + zip.readUInt16LE(at + 30) + zip.readUInt16LE(at + 32);
  }
  return undefined;
}
