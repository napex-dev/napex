// ApexPages.Action: a Visualforce action expression and what invoking it gives (case tests/Tst_ApexPagesAction).

import { NotImplementedError, definePlugin, stringOrNull, type Value } from '@napex/plugin-api';

const expressionOf = (self: Value) => ((self as { v: { native: unknown } }).v.native as { expression: string | null }).expression;

export const visualforceActionPlugin = definePlugin({
  name: 'stdlib/visualforce-action',
  register(r) {
    r.defineClass('ApexPages.Action', {
      namespace: 'System',
      // An immediate expression `{!x}` is kept as the deferred `#{x}`.
      constructors: [{
        params: ['String'],
        impl: (_, self, [expression]) => {
          self.native = { expression: expression?.t === 'String' ? expression.v.replace(/^\{!/, '#{') : null };
        },
      }],
      instance: {
        getExpression: { params: [], returns: 'String', impl: (_, self) => stringOrNull(expressionOf(self)) },
        // Only the standard `List` action is recorded: outside a page it goes nowhere.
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
