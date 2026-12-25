// ApexPages.Action: a Visualforce action expression and what invoking it gives (case tests/Tst_ApexPagesAction).

import { NotImplementedError, defineNativeClasses, stringOrNull, type Value } from '@napex/apex-model';

const expressionOf = (self: Value) => ((self as { v: { native: unknown } }).v.native as { expression: string | null }).expression;

export const visualforceActionClasses = defineNativeClasses({
  name: 'apex-classes/visualforce-action',
  register(r) {
    r.defineClass('ApexPages.Action', {
      namespace: 'System',
      constructors: [{
        params: ['String'],
        impl: (_, self, [expression]) => {
          self.native = { expression: expression?.t === 'String' ? expression.v.replace(/^\{!/, '#{') : null };
        },
      }],
      instance: {
        getExpression: { params: [], returns: 'String', impl: (_, self) => stringOrNull(expressionOf(self)) },
        invoke: {
          params: [],
          returns: 'PageReference',
          impl: (ctx, self) => {
            const expression = expressionOf(self);
            if (expression?.toLowerCase() === '#{list}') return null;
            throw new NotImplementedError(`ApexPages.Action.invoke() of ${expression ?? 'a null expression'}`, ctx.loc);
          },
        },
      },
    });
  },
});
