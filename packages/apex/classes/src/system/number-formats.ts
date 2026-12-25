// Integer.format and the like, in the running user's locale (cases numbers/*, tests/Tst_NumberFormatLocale).
import { defineNativeClasses } from '@napex/apex-model';
import { formatNumber } from '@napex/apex-values';
import { runningLocale } from '@napex/org/records';
import { orgRun } from '../apex-host/index.ts';

export const numberFormatsClasses = defineNativeClasses({
  name: 'apex-classes/number-formats',
  register(r) {
    for (const name of ['Integer', 'Long', 'Double', 'Decimal']) {
      r.defineClass(name, { namespace: 'System', instance: { format: { params: [], returns: 'String', impl: (ctx, self) => formatNumber(self, runningLocale(orgRun(ctx), ctx.loc), ctx.loc) } } });
    }
  },
});
