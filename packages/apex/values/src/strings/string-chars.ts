// String.getChars and String.fromCharArray: a string as its UTF-16 code units and back (cases strings/004, 005).

import { ApexException, integer, string, type NativeContext, type Value } from '@napex/apex-model';

export function charsOf(ctx: NativeContext, text: string): Value {
  return ctx.listOf('Integer', Array.from({ length: text.length }, (_, i) => integer(text.charCodeAt(i))));
}

export function stringOfChars(ctx: NativeContext, list: Value): Value {
  if (list === null) throw new ApexException('System.NullPointerException', 'Argument cannot be null');
  const n = ctx.call(list, 'size', []);
  let out = '';
  for (let i = 0; i < (n?.t === 'Integer' ? n.v : 0); i++) {
    const c = ctx.call(list, 'get', [integer(i)]);
    if (c?.t !== 'Integer') throw new ApexException('System.NullPointerException', 'Argument cannot be null');
    out += String.fromCharCode(c.v);
  }
  return string(out);
}
