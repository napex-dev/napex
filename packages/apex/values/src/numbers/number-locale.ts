// The thousands and decimal separators a number is written with in the running user's locale (cases tests/Tst_NumberFormatLocale, Tst_DoubleFormat, Tst_UserLocaleDates).

import { NotImplementedError, type SourceLoc } from '@napex/apex-model';

export function separatorsOf(locale: string, loc?: SourceLoc): { group: string; decimal: string } {
  if (locale === 'da_DK' || locale === 'es') return { group: '.', decimal: ',' };
  if (locale === 'en_US') return { group: ',', decimal: '.' };
  throw new NotImplementedError(`format() of a number in the locale ${locale}`, loc);
}
