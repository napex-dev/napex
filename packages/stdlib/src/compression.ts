// Compression namespace (cases compression/*): ZipWriter, ZipReader and ZipEntry over a real zip container, deflated with node:zlib.

import { deflateRawSync, inflateRawSync } from 'node:zlib';
import { ApexException, blobOf, javaHashOrder, blobValue, datetimeValue, definePlugin, integer, string, type ApexObject, type NativeContext, type Value } from '@napex/plugin-api';

/** What the reader keeps of an entry: its header fields and where its data sits. */
interface EntryRecord {
  name: string;
  method: number;
  compressedSize: number;
  size: number;
  modified: number;
  comment: string;
  /** Offset of the entry's local header. */
  offset: number;
}

interface WriterState {
  /** Entries by name, in the order they were added. */
  entries: Map<string, Uint8Array>;
}

interface ReaderState {
  bytes: Uint8Array;
  entries: Map<string, EntryRecord>;
}

const EOCD = 0x06054b50;
const CENTRAL = 0x02014b50;
const LOCAL = 0x04034b50;

const zipException = (message: string) => new ApexException('Compression.ZipException', message);

/** The org's message for a blob it cannot read as a zip (cases compression/006). */
const unreadable = () => zipException('Could not load Zip \nError reading Zip content from SeekableInMemoryByteChannel');

const crcTable = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (const b of bytes) c = crcTable[(c ^ b) & 0xff]! ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/** MS-DOS time and date words of an instant, in UTC. */
function dosTime(ms: number): { time: number; date: number } {
  const d = new Date(ms);
  const year = Math.max(d.getUTCFullYear(), 1980);
  return {
    time: (d.getUTCHours() << 11) | (d.getUTCMinutes() << 5) | (d.getUTCSeconds() >> 1),
    date: ((year - 1980) << 9) | ((d.getUTCMonth() + 1) << 5) | d.getUTCDate(),
  };
}

function fromDosTime(time: number, date: number): number {
  return Date.UTC(1980 + (date >> 9), ((date >> 5) & 0xf) - 1, date & 0x1f, time >> 11, (time >> 5) & 0x3f, (time & 0x1f) * 2);
}

/** The archive of the entries, each deflated (an empty one stored), with its central directory. */
export function writeZip(entries: Map<string, Uint8Array>, now: number): Uint8Array {
  const locals: Buffer[] = [];
  const centrals: Buffer[] = [];
  const { time, date } = dosTime(now);
  let offset = 0;
  for (const [name, data] of entries) {
    const nameBytes = Buffer.from(name, 'utf8');
    const method = data.length === 0 ? 0 : 8;
    const body = method === 0 ? Buffer.from(data) : deflateRawSync(data);
    const crc = crc32(data);
    const local = Buffer.alloc(30 + nameBytes.length);
    local.writeUInt32LE(LOCAL, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0x0800, 6); // UTF-8 names
    local.writeUInt16LE(method, 8);
    local.writeUInt16LE(time, 10);
    local.writeUInt16LE(date, 12);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(body.length, 18);
    local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(nameBytes.length, 26);
    nameBytes.copy(local, 30);
    const central = Buffer.alloc(46 + nameBytes.length);
    central.writeUInt32LE(CENTRAL, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0x0800, 8);
    central.writeUInt16LE(method, 10);
    central.writeUInt16LE(time, 12);
    central.writeUInt16LE(date, 14);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(body.length, 20);
    central.writeUInt32LE(data.length, 24);
    central.writeUInt16LE(nameBytes.length, 28);
    central.writeUInt32LE(offset, 42);
    nameBytes.copy(central, 46);
    locals.push(local, body);
    centrals.push(central);
    offset += local.length + body.length;
  }
  const directory = Buffer.concat(centrals);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(EOCD, 0);
  end.writeUInt16LE(entries.size, 8);
  end.writeUInt16LE(entries.size, 10);
  end.writeUInt32LE(directory.length, 12);
  end.writeUInt32LE(offset, 16);
  return new Uint8Array(Buffer.concat([...locals, directory, end]));
}

/** The entries of an archive, in the order a Java HashMap of their names iterates (cases compression/007, 008). Anything unreadable is the org's ZipException. */
export function readZip(bytes: Uint8Array): Map<string, EntryRecord> {
  const buf = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.length);
  let end = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 22 - 0xffff); i--) {
    if (buf.readUInt32LE(i) === EOCD) {
      end = i;
      break;
    }
  }
  if (end < 0) throw unreadable();
  const count = buf.readUInt16LE(end + 10);
  let at = buf.readUInt32LE(end + 16);
  const found: EntryRecord[] = [];
  for (let n = 0; n < count; n++) {
    if (at + 46 > buf.length || buf.readUInt32LE(at) !== CENTRAL) throw unreadable();
    const nameLength = buf.readUInt16LE(at + 28);
    const extraLength = buf.readUInt16LE(at + 30);
    const commentLength = buf.readUInt16LE(at + 32);
    if (at + 46 + nameLength + extraLength + commentLength > buf.length) throw unreadable();
    found.push({
      name: buf.toString('utf8', at + 46, at + 46 + nameLength),
      method: buf.readUInt16LE(at + 10),
      modified: fromDosTime(buf.readUInt16LE(at + 12), buf.readUInt16LE(at + 14)),
      compressedSize: buf.readUInt32LE(at + 20),
      size: buf.readUInt32LE(at + 24),
      comment: buf.toString('utf8', at + 46 + nameLength + extraLength, at + 46 + nameLength + extraLength + commentLength),
      offset: buf.readUInt32LE(at + 42),
    });
    at += 46 + nameLength + extraLength + commentLength;
  }
  return new Map(javaHashOrder(found.map((e) => e.name)).map((name) => [name, found.find((e) => e.name === name)!]));
}

/** The data of an entry, inflated. */
function entryData(bytes: Uint8Array, e: EntryRecord): Uint8Array {
  const buf = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.length);
  if (e.offset + 30 > buf.length || buf.readUInt32LE(e.offset) !== LOCAL) throw unreadable();
  const start = e.offset + 30 + buf.readUInt16LE(e.offset + 26) + buf.readUInt16LE(e.offset + 28);
  const raw = buf.subarray(start, start + e.compressedSize);
  return new Uint8Array(e.method === 8 ? inflateRawSync(raw) : raw);
}

const writer = (self: Value) => (self as { v: ApexObject }).v.native as WriterState;
const reader = (self: Value) => (self as { v: ApexObject }).v.native as ReaderState;
const entryOf = (v: Value | undefined) => (v as { v: ApexObject }).v.native as EntryRecord;

const ZIP_ENTRY = 'Compression.ZipEntry';

function entryObject(ctx: NativeContext, e: EntryRecord): Value {
  return ctx.newObject({ name: ZIP_ENTRY, args: [] }, e);
}

/** The entry of a name: null when the archive has none (case compression/009). */
function lookup(self: Value, name: Value | undefined): EntryRecord | undefined {
  return name?.t === 'String' ? reader(self).entries.get(name.v) : undefined;
}

export const compressionPlugin = definePlugin({
  name: 'stdlib/compression',
  register(r) {
    r.defineClass('ZipException', { namespace: 'Compression', superclass: 'Exception' });
    r.defineClass('ZipEntry', {
      namespace: 'Compression',
      instance: {
        getName: { params: [], returns: 'String', impl: (_c, self) => string(entryOf(self).name) },
        getUncompressedSize: { params: [], returns: 'Integer', impl: (_c, self) => integer(entryOf(self).size) },
        getCompressedSize: { params: [], returns: 'Integer', impl: (_c, self) => integer(entryOf(self).compressedSize) },
        getLastModifiedTime: { params: [], returns: 'Datetime', impl: (_c, self) => datetimeValue(entryOf(self).modified) },
        getComment: { params: [], returns: 'String', impl: (_c, self) => string(entryOf(self).comment) },
      },
    });
    r.defineClass('ZipWriter', {
      namespace: 'Compression',
      constructors: [{ params: [], impl: (_ctx, self) => void (self.native = { entries: new Map() } satisfies WriterState) }],
      instance: {
        addEntry: {
          params: ['String', 'Blob'],
          returns: 'void',
          impl: (_c, self, [name, data]) => {
            if (name?.t !== 'String' || name.v === '') throw zipException('Entry name empty');
            const s = writer(self);
            if (s.entries.has(name.v)) throw zipException(`Duplicate entry "${name.v}" specified`);
            s.entries.set(name.v, blobOf(data) ?? new Uint8Array(0));
            return null;
          },
        },
        getArchive: { params: [], returns: 'Blob', impl: (_c, self) => blobValue(writeZip(writer(self).entries, Date.now())) },
      },
    });
    r.defineClass('ZipReader', {
      namespace: 'Compression',
      constructors: [
        {
          params: ['Blob'],
          impl: (_ctx, self, [blob]) => {
            const bytes = blobOf(blob);
            if (!bytes) throw unreadable();
            self.native = { bytes, entries: readZip(bytes) } satisfies ReaderState;
          },
        },
      ],
      instance: {
        getEntries: {
          params: [],
          returns: 'List<Compression.ZipEntry>',
          impl: (ctx, self) => {
            const out = ctx.construct({ name: 'List', args: [{ name: ZIP_ENTRY, args: [] }] }, []);
            for (const e of reader(self).entries.values()) ctx.call(out, 'add', [entryObject(ctx, e)]);
            return out;
          },
        },
        getEntriesMap: {
          params: [],
          returns: 'Map<String,Compression.ZipEntry>',
          impl: (ctx, self) => {
            const out = ctx.construct({ name: 'Map', args: [{ name: 'String', args: [] }, { name: ZIP_ENTRY, args: [] }] }, []);
            for (const e of reader(self).entries.values()) ctx.call(out, 'put', [string(e.name), entryObject(ctx, e)]);
            return out;
          },
        },
        getEntry: { params: ['String'], returns: 'Compression.ZipEntry', impl: (ctx, self, [name]) => (lookup(self, name) ? entryObject(ctx, lookup(self, name)!) : null) },
        extract: [
          {
            params: ['String'],
            returns: 'Blob',
            impl: (_c, self, [name]) => {
              const e = lookup(self, name);
              // The org dereferences the missing entry (case compression/003).
              if (!e) throw new ApexException('System.NullPointerException', 'Attempt to de-reference a null object');
              return blobValue(entryData(reader(self).bytes, e));
            },
          },
          { params: ['Compression.ZipEntry'], returns: 'Blob', impl: (_c, self, [entry]) => blobValue(entryData(reader(self).bytes, entryOf(entry))) },
        ],
      },
    });
  },
});
