// Blob (cases encoding/001, 022 to 028): bytes. Blob.valueOf encodes a String as UTF-8, and Blob.toPdf makes a PDF file of markup.

import { NotImplementedError, ApexException, blobOf, blobValue, boolean, defineNativeClasses, integer, nowMs, nullArgument, string, type NativeContext, type Value } from '@napex/apex-model';
import { immutableCopy, writePdf, layoutPdf } from '@napex/apex-values';

export function blobArg(v: Value | undefined): Uint8Array {
  if (v === null || v === undefined) throw nullArgument();
  const b = blobOf(v);
  if (!b) throw new Error('expected a Blob argument');
  return b;
}

export function utf8Text(bytes: Uint8Array): string {
  try {
    return new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes);
  } catch {
    throw new ApexException('System.StringException', 'BLOB is not a valid UTF-8 string');
  }
}

function pdfOf(ctx: NativeContext, markup: Value | undefined): Value {
  if (markup === null || markup === undefined) throw nullArgument();
  const html = (markup as { v: string }).v;
  const layout = layoutPdf(html);
  if (!layout) throw new NotImplementedError('Blob.toPdf with a page break after an empty first block, which fails in the org', ctx.loc);
  if (layout.lacksCharacters && /arial unicode ms/i.test(html)) throw new NotImplementedError('Blob.toPdf with characters that need the font Arial Unicode MS', ctx.loc);
  return blobValue(writePdf(layout, nowMs()));
}

const same = (a: Uint8Array, b: Uint8Array) => a.length === b.length && a.every((x, i) => x === b[i]);

export const blobClasses = defineNativeClasses({
  name: 'apex-classes/blob',
  register(r) {
    r.defineClass('Blob', {
      heapSize: () => 4,
      namespace: 'System',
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
        toPdf: { params: ['String'], returns: 'Blob', impl: (ctx: NativeContext, [markup]: Value[]) => pdfOf(ctx, markup) },
      },
      instance: {
        size: { params: [], returns: 'Integer', impl: (_: NativeContext, self: Value) => integer(blobArg(self).length) },
        toString: { params: [], returns: 'String', impl: (_: NativeContext, self: Value) => string(utf8Text(blobArg(self))) },
        equals: { params: ['Object'], returns: 'Boolean', impl: (_: NativeContext, self: Value, [o]: Value[]) => { const b = blobOf(o); return boolean(b !== undefined && same(b, blobArg(self))); } },
        hashCode: { params: [], returns: 'Integer', impl: (_: NativeContext, self: Value) => integer(blobArg(self).reduce((h, x) => (Math.imul(31, h) + ((x << 24) >> 24)) | 0, 1)) },
      },
    });
  },
});
