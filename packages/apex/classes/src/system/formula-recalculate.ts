// System.Formula.recalculateFormulas and the results it returns.
import { NotImplementedError, boolean, defineNativeClasses, nullPointer, sobjectOf, type NativeContext, type SObjectState, type Value } from '@napex/apex-model';
import { recalculate } from '@napex/org/formulas';
import { formulaHostOf } from '../apex-host/index.ts';

function sobjectsOf(ctx: NativeContext, list: Value): SObjectState[] {
  if (list === null) throw nullPointer();
  const items = ctx.items(list);
  if (!items) throw new NotImplementedError('Formula.recalculateFormulas of a value that is not a list', ctx.loc);
  return items.map((item) => {
    if (item === null) throw nullPointer();
    const s = item.t === 'Ref' ? sobjectOf(item.v) : undefined;
    if (!s) throw new NotImplementedError('Formula.recalculateFormulas of a list that holds a non-SObject', ctx.loc);
    return s;
  });
}

export const formulaClasses = defineNativeClasses({
  name: 'apex-classes/formula',
  register(r) {
    r.defineClass('Formula', {
      namespace: 'System',
      statics: {
        recalculateFormulas: [
          {
            params: ['List<SObject>'],
            returns: 'List<System.FormulaRecalcResult>',
            impl: (ctx, [list]) => {
              const states = sobjectsOf(ctx, list ?? null);
              recalculate(formulaHostOf(ctx), states);
              return ctx.listOf('System.FormulaRecalcResult', states.map(() => ctx.newObject({ name: 'System.FormulaRecalcResult', args: [] }, {})));
            },
          },
        ],
      },
    });
    r.defineClass('FormulaRecalcResult', {
      namespace: 'System',
      instance: {
        isSuccess: { params: [], returns: 'Boolean', impl: () => boolean(true) },
        getErrors: {
          params: [],
          returns: 'List<System.FormulaRecalcFieldError>',
          impl: (ctx) => ctx.listOf('System.FormulaRecalcFieldError', []),
        },
      },
    });
    r.defineClass('FormulaRecalcFieldError', { namespace: 'System' });
  },
});
