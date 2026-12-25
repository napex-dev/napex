// String.template: fills ${key} placeholders from a map (case strings/031).

import { ApexException, defineNativeClasses, string, type NativeContext, type Value } from '@napex/apex-model';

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

export const stringTemplateClasses = defineNativeClasses({
  name: 'apex-values/string-template',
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
