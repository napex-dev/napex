// String.template: fills ${key} placeholders from a map (case strings/031).

import { ApexException, definePlugin, string, type NativeContext, type Value } from '@napex/plugin-api';

/**
 * `${key}` is replaced by the map's value for the exact key (a missing key is a StringException, a null value reads `null`);
 * `$$` is one `$` and what follows is plain text; `$` without `{`, and a `${` never closed, stay as they are.
 */
function fill(ctx: NativeContext, text: string, values: Value): string {
  let out = '';
  for (let i = 0; i < text.length; i++) {
    if (text[i] === '$' && text[i + 1] === '$') {
      out += '$';
      i++;
    } else if (text[i] === '$' && text[i + 1] === '{' && text.indexOf('}', i + 2) >= 0) {
      const end = text.indexOf('}', i + 2);
      const key = text.slice(i + 2, end);
      if (!(ctx.call(values, 'containsKey', [string(key)]) as { v: boolean }).v) throw new ApexException('System.StringException', `No value found for key ${key}`);
      out += ctx.toString(ctx.call(values, 'get', [string(key)]));
      i = end;
    } else out += text[i];
  }
  return out;
}

export const stringTemplatePlugin = definePlugin({
  name: 'stdlib/string-template',
  register(r) {
    r.defineClass('String', {
      namespace: 'System',
      instance: {
        template: {
          params: ['Map<String,Object>'],
          returns: 'String',
          impl: (ctx, self, [values]) => {
            if (values === null || values === undefined) throw new ApexException('System.NullPointerException', 'Argument cannot be null.');
            return string(fill(ctx, (self as { v: string }).v, values));
          },
        },
      },
    });
  },
});
