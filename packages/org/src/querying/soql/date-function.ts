// SOQL date functions in a query (cases soql/130-132, 245): CALENDAR_YEAR and FISCAL_YEAR of a Date or Datetime field.

import { MS_PER_DAY, NotImplementedError, civil, integer, temporalOf, type DateFunction, type FieldDescribe, type Value } from '@napex/apex-model';
import { fiscalYearStartsInJanuary } from '../../records/index.ts';
import type { Asking } from '../querier.ts';

export function checkDateFunctionField(at: Asking, fn: DateFunction, f: FieldDescribe | undefined): void {
  if (f?.type !== 'date' && f?.type !== 'datetime') throw new NotImplementedError(`${fn.toUpperCase()} of ${f ? `${f.name}, a ${f.type} field` : 'a field the schema does not list'}`, at.loc, f ? 'platform' : 'project-data');
}

export function dateFunctionValue(at: Asking, fn: DateFunction, value: Value): Value {
  const t = value === null ? undefined : temporalOf(value);
  if (!t) return null;
  const day = t.kind === 'Datetime' ? Math.floor(t.key / MS_PER_DAY) : t.key;
  switch (fn) {
    case 'calendar_year':
      return integer(civil(day).year);
    case 'fiscal_year': {
      if (!fiscalYearStartsInJanuary(at.run)) throw new NotImplementedError('FISCAL_YEAR with a fiscal year that does not start in January', at.loc);
      return integer(civil(day).year);
    }
  }
}
