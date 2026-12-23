// String.getChars and String.fromCharArray: a string as its UTF-16 code units and back (cases strings/004, 005).

import { ApexException, integer, string, type NativeContext, type Value } from '@napex/plugin-api';

/** `'abc'.getChars()`: one Integer per UTF-16 code unit, in a new list each call. */
export function charsOf(ctx: NativeContext, text: string): Value {
  const list = ctx.construct({ name: 'List', args: [{ name: 'Integer', args: [] }] }, []);
  for (let i = 0; i < text.length; i++) ctx.call(list, 'add', [integer(text.charCodeAt(i))]);
  return list;
}

/** `String.fromCharArray(List<Integer>)`: the string those code units spell. */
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
