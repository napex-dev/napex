// The `@salesforce/i18n/*` values that follow from the user's locale; the language is another setting of the user (virtual.ts).

import type { Facts } from './facts.ts';

/** Date formats an org writes where CLDR's differ: `da-DK` is read off a picture of an org's form, the others are CLDR's. */
const ORG_DATE_FORMATS: { [locale: string]: string } = {
  'da-DK': 'dd-MM-yyyy',
};

/** A key left out keeps the published en-US default. */
export function i18nOf(flagLocale = 'en_US', timeZone = 'GMT', currency = 'USD'): Facts['i18n'] {
  const locale = flagLocale.replace(/_/g, '-').split('-').slice(0, 2).join('-');
  const lang = locale.split('-')[0]!;
  const out: Facts['i18n'] = { locale, timeZone, currency, dir: ['ar', 'he', 'fa', 'ur'].includes(lang) ? 'rtl' : 'ltr' };
  const parts = (options: Intl.NumberFormatOptions, value: number) => new Intl.NumberFormat(locale, options).formatToParts(value);
  const number = parts({}, -1234567.5);
  const part = (type: string) => number.find((p) => p.type === type)?.value;
  out['number.decimalSeparator'] = part('decimal') ?? '.';
  out['number.groupingSeparator'] = part('group') ?? ',';
  out['number.currencySymbol'] = parts({ style: 'currency', currency, currencyDisplay: 'narrowSymbol' }, 1).find((p) => p.type === 'currency')?.value ?? currency;
  // Intl counts the week's days from Monday as 1, the base components from Sunday as 1.
  const week = new Intl.Locale(locale) as Intl.Locale & { getWeekInfo?(): { firstDay: number }; weekInfo?: { firstDay: number } };
  const firstDay = (week.getWeekInfo?.() ?? week.weekInfo)?.firstDay;
  out.firstDayOfWeek = firstDay ? (firstDay % 7) + 1 : 1;
  if (locale === 'en-US') return out;
  // CLDR patterns, as the base date and time components read them.
  const pattern = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(locale, { ...options, timeZone: 'UTC' })
      .formatToParts(new Date(Date.UTC(2003, 0, 2, 4, 5, 6)))
      .map((p) => {
        if (p.type === 'day') return p.value.length > 1 ? 'dd' : 'd';
        if (p.type === 'month') return /^\d+$/.test(p.value) ? (p.value.length > 1 ? 'MM' : 'M') : p.value.length > 4 ? 'MMMM' : 'MMM';
        if (p.type === 'year') return 'yyyy';
        if (p.type === 'weekday') return 'EEEE';
        if (p.type === 'hour') return new Intl.DateTimeFormat(locale, options).resolvedOptions().hour12 ? 'h' : 'HH';
        if (p.type === 'minute') return 'mm';
        if (p.type === 'second') return 'ss';
        if (p.type === 'dayPeriod') return 'a';
        return /[A-Za-z]/.test(p.value) ? `'${p.value}'` : p.value;
      })
      .join('');
  for (const style of ['short', 'medium', 'long'] as const) out[`dateTime.${style}DateFormat`] = pattern({ dateStyle: style });
  const written = ORG_DATE_FORMATS[locale];
  if (written) out['dateTime.shortDateFormat'] = out['dateTime.mediumDateFormat'] = written;
  out['dateTime.shortTimeFormat'] = pattern({ timeStyle: 'short' });
  out['dateTime.mediumTimeFormat'] = pattern({ timeStyle: 'medium' });
  for (const style of ['short', 'medium', 'long'] as const) out[`dateTime.${style}DateTimeFormat`] = `${out[`dateTime.${style}DateFormat`]} ${out['dateTime.shortTimeFormat']}`;
  return out;
}
