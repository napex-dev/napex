// EncodingUtil (cases encoding/002-004, 007, 009).

import { NotImplementedError, ApexException, blobValue, definePlugin, nullArgument, string, type NativeContext, type Value } from '@napex/plugin-api';
import { blobArg } from './blob.ts';

const text = (v: Value | undefined): string => {
  if (v === null || v === undefined) throw nullArgument();
  return (v as { v: string }).v;
};

/** The charset of urlEncode/urlDecode; other names are not recorded except the refusal of unknown ones. */
function charset(ctx: NativeContext, v: Value | undefined): 'utf-8' | 'iso-8859-1' {
  const name = text(v).toLowerCase();
  if (name === 'utf-8') return 'utf-8';
  if (name === 'iso-8859-1') return 'iso-8859-1';
  if (/^(utf-?\d+|us-ascii|windows-\d+|iso-?[\d-]+)$/.test(name)) throw new NotImplementedError(`EncodingUtil with charset ${text(v)}`, ctx.loc);
  throw new ApexException('System.StringException', `Encoding ${text(v)} is not supported`);
}

function bytesOf(ctx: NativeContext, s: string, cs: 'utf-8' | 'iso-8859-1'): Uint8Array {
  if (cs === 'utf-8') return new TextEncoder().encode(s);
  const over = [...s].find((c) => c.codePointAt(0)! > 0xff);
  if (over !== undefined) throw new NotImplementedError(`urlEncode of ${JSON.stringify(over)} (above U+00FF) in ISO-8859-1`, ctx.loc);
  return Uint8Array.from([...s].map((c) => c.charCodeAt(0)));
}

/** Node's iso-8859-1 TextDecoder is windows-1252; Latin-1 maps each byte to the code point of the same number. */
const decodeBytes = (bytes: number[], cs: 'utf-8' | 'iso-8859-1'): string =>
  cs === 'utf-8' ? new TextDecoder('utf-8').decode(Uint8Array.from(bytes)) : String.fromCharCode(...bytes);

/** java.net.URLEncoder: letters, digits and `.-*_` stay, a space is `+`, the rest is %XX of the bytes. */
function urlEncode(ctx: NativeContext, s: string, cs: 'utf-8' | 'iso-8859-1'): string {
  let out = '';
  for (const b of bytesOf(ctx, s, cs)) {
    const c = String.fromCharCode(b);
    if (/[A-Za-z0-9.\-*_]/.test(c)) out += c;
    else if (b === 0x20) out += '+';
    else out += `%${b.toString(16).toUpperCase().padStart(2, '0')}`;
  }
  return out;
}

function urlDecode(ctx: NativeContext, s: string, cs: 'utf-8' | 'iso-8859-1'): string {
  // Literal characters pass through as they are; each run of %XX escapes is decoded as bytes in the charset.
  let out = '';
  let bytes: number[] = [];
  const flush = () => {
    if (bytes.length) out += decodeBytes(bytes, cs);
    bytes = [];
  };
  const chars = [...s];
  for (let i = 0; i < chars.length; i++) {
    const c = chars[i]!;
    if (c === '%') {
      const hex = chars.slice(i + 1, i + 3).join('');
      if (hex.length === 2 && /^[0-9a-fA-F]{2}$/.test(hex)) bytes.push(parseInt(hex, 16));
      else if (hex.length === 2) {
        const at = /^[0-9a-fA-F]/.test(hex) ? 1 : 0;
        throw new ApexException('System.StringException', `URLDecoder: Illegal hex characters in escape (%) pattern - Error at index ${at} in: "${hex}"`);
      } else throw new NotImplementedError('urlDecode of an incomplete trailing escape', ctx.loc);
      i += 2;
    } else {
      flush();
      out += c === '+' ? ' ' : c;
    }
  }
  flush();
  return out;
}

const B64 = /^[A-Za-z0-9+/]*$/;

export const encodingPlugin = definePlugin({
  name: 'stdlib/encoding',
  register(r) {
    r.defineClass('EncodingUtil', {
      namespace: 'System',
      statics: {
        base64Encode: [{ params: ['Blob'], returns: 'String', impl: (_: NativeContext, [b]: Value[]) => string(Buffer.from(blobArg(b)).toString('base64')) }],
        base64Decode: [
          {
            params: ['String'],
            returns: 'Blob',
            impl: (ctx: NativeContext, [s]: Value[]) => {
              // Whitespace is ignored and padding is optional (case encoding/009).
              const t = text(s).replace(/\s+/g, '');
              const bad = [...t.replace(/=+$/, '')].find((c) => !/[A-Za-z0-9+/=]/.test(c));
              if (bad !== undefined) throw new ApexException('System.StringException', `Unrecognized base64 character: ${bad}`);
              const body = t.replace(/=+$/, '');
              if (!B64.test(body)) throw new NotImplementedError('base64Decode with padding inside the text', ctx.loc);
              return blobValue(new Uint8Array(Buffer.from(body, 'base64')));
            },
          },
        ],
        convertToHex: [{ params: ['Blob'], returns: 'String', impl: (_: NativeContext, [b]: Value[]) => string(Buffer.from(blobArg(b)).toString('hex')) }],
        convertFromHex: [
          {
            params: ['String'],
            returns: 'Blob',
            impl: (_: NativeContext, [s]: Value[]) => {
              const t = text(s);
              if (t.length % 2 !== 0) throw new ApexException('System.InvalidParameterValueException', `input string must be an even number of characters long, but was ${t.length}`);
              const bad = [...t].findIndex((c) => !/[0-9a-fA-F]/.test(c));
              if (bad >= 0) throw new ApexException('System.InvalidParameterValueException', `Illegal hexadecimal character ${t[bad]} at index ${bad}`);
              return blobValue(new Uint8Array(Buffer.from(t, 'hex')));
            },
          },
        ],
        urlEncode: [{ params: ['String', 'String'], returns: 'String', impl: (ctx: NativeContext, [s, e]: Value[]) => { const t = text(s); return string(urlEncode(ctx, t, charset(ctx, e))); } }],
        urlDecode: [{ params: ['String', 'String'], returns: 'String', impl: (ctx: NativeContext, [s, e]: Value[]) => { const t = text(s); return string(urlDecode(ctx, t, charset(ctx, e))); } }],
      },
    });
  },
});
