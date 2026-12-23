// SOQL date functions in a query (cases soql/130-132, 245): CALENDAR_YEAR and FISCAL_YEAR of a Date or Datetime field.

import { MS_PER_DAY, NotImplementedError, civil, integer, temporalOf, type DateFunction, type FieldDescribe, type NativeContext, type Value } from '@napex/plugin-api';
import { offsetAt } from './dates.ts';
import { rowsNamed } from './org-store.ts';
import { runningTimeZone } from './userinfo.ts';

/** Refuses the fields whose function value is not recorded: a Date field, or a Datetime one, which is read in the user's time zone (case soql/131). */
export function checkDateFunctionField(ctx: NativeContext, fn: DateFunction, f: FieldDescribe | undefined): void {
  if (f?.type !== 'date' && f?.type !== 'datetime') throw new NotImplementedError(`${fn.toUpperCase()} of ${f ? `${f.name}, a ${f.type} field` : 'a field the schema does not list'}`, ctx.loc);
}

/** The function of a stored field value: null stays null. */
export function dateFunctionValue(ctx: NativeContext, fn: DateFunction, value: Value): Value {
  const t = value === null ? undefined : temporalOf(value);
  if (!t) return null;
  const day = t.kind === 'Datetime' ? Math.floor((t.key + offsetAt(runningTimeZone(ctx), t.key)) / MS_PER_DAY) : t.key;
  switch (fn) {
    case 'calendar_year':
      return integer(civil(day).year);
    case 'fiscal_year': {
      // A fiscal year that starts in January is the calendar year (case soql/245); another start is not recorded.
      const start = rowsNamed(ctx, 'Organization')[0]?.fields.get('fiscalyearstartmonth')?.value;
      if (start && Number(start.v) !== 1) throw new NotImplementedError('FISCAL_YEAR with a fiscal year that does not start in January', ctx.loc);
      return integer(civil(day).year);
    }
  }
}
