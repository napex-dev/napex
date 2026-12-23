// The thousands and decimal separators a number is written with in the running user's locale (cases tests/Tst_NumberFormatLocale, Tst_DoubleFormat, Tst_UserLocaleDates).

import { NotImplementedError, type NativeContext } from '@napex/plugin-api';
import { runningLocale } from './userinfo.ts';

/** The separators of the locales recorded; another locale is a Gap. */
export function separatorsOf(ctx: NativeContext): { group: string; decimal: string } {
  const locale = runningLocale(ctx);
  if (locale === 'da_DK' || locale === 'es') return { group: '.', decimal: ',' };
  if (locale === 'en_US') return { group: ',', decimal: '.' };
  throw new NotImplementedError(`format() of a number in the locale ${locale}`, ctx.loc);
}
