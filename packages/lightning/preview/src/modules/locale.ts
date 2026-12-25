// The `@salesforce/i18n/*` values that follow from the user's locale; the language is another setting of the user (virtual.ts).

export type I18n = Record<string, string | number | boolean>;

const ORG_KEYS = [
  'dateTime.shortDateFormat',
  'dateTime.mediumDateFormat',
  'dateTime.longDateFormat',
  'dateTime.shortTimeFormat',
  'dateTime.mediumTimeFormat',
  'dateTime.shortDateTimeFormat',
  'dateTime.mediumDateTimeFormat',
  'dateTime.longDateTimeFormat',
  'number.decimalSeparator',
  'number.groupingSeparator',
  'number.percentFormat',
  'number.minusSign',
  'number.exponentialSign',
  'firstDayOfWeek',
] as const;

const ORG_LOCALES: { [locale: string]: (string | number)[] } = {
  'en-US': ['M/d/yyyy', 'MMM d, yyyy', 'MMMM d, yyyy', 'h:mm a', 'h:mm:ss a', 'M/d/yyyy, h:mm a', 'MMM d, yyyy, h:mm:ss a', 'M/d/yyyy, h:mm:ss a z', '.', ',', '#,##0%', '-', 'E', 1],
  'da': ['dd.MM.yyyy', 'd. MMM yyyy', 'd. MMMM yyyy', 'HH.mm', 'HH.mm.ss', 'dd.MM.yyyy HH.mm', 'd. MMM yyyy HH.mm.ss', 'dd.MM.yyyy HH.mm.ss z', ',', '.', '#,##0\u00a0%', '-', 'E', 2],
  'da-DK': ['dd.MM.yyyy', 'd. MMM yyyy', 'd. MMMM yyyy', 'HH.mm', 'HH.mm.ss', 'dd.MM.yyyy HH.mm', 'd. MMM yyyy HH.mm.ss', 'dd.MM.yyyy HH.mm.ss z', ',', '.', '#,##0\u00a0%', '-', 'E', 2],
  'de-DE': ['dd.MM.yyyy', 'dd.MM.yyyy', 'd. MMMM yyyy', 'HH:mm', 'HH:mm:ss', 'dd.MM.yyyy, HH:mm', 'dd.MM.yyyy, HH:mm:ss', 'dd.MM.yyyy, HH:mm:ss z', ',', '.', '#,##0\u00a0%', '-', 'E', 2],
  'en-GB': ['dd/MM/yyyy', 'd MMM yyyy', 'd MMMM yyyy', 'HH:mm', 'HH:mm:ss', 'dd/MM/yyyy, HH:mm', 'd MMM yyyy, HH:mm:ss', 'dd/MM/yyyy, HH:mm:ss z', '.', ',', '#,##0%', '-', 'E', 2],
  'fr-FR': ['dd/MM/yyyy', 'd MMM yyyy', 'd MMMM yyyy', 'HH:mm', 'HH:mm:ss', 'dd/MM/yyyy HH:mm', 'd MMM yyyy, HH:mm:ss', 'dd/MM/yyyy HH:mm:ss z', ',', '\u202f', '#,##0\u00a0%', '-', 'E', 2],
  'nb-NO': ['dd.MM.yyyy', 'd. MMM yyyy', 'd. MMMM yyyy', 'HH:mm', 'HH:mm:ss', 'dd.MM.yyyy, HH:mm', 'd. MMM yyyy, HH:mm:ss', 'dd.MM.yyyy, HH:mm:ss z', ',', '\u00a0', '#,##0\u00a0%', '\u2212', 'E', 2],
  'nl-NL': ['dd-MM-yyyy', 'd MMM yyyy', 'd MMMM yyyy', 'HH:mm', 'HH:mm:ss', 'dd-MM-yyyy HH:mm', 'd MMM yyyy HH:mm:ss', 'dd-MM-yyyy HH:mm:ss z', ',', '.', '#,##0%', '-', 'E', 2],
  'sv-SE': ['yyyy-MM-dd', 'd MMM yyyy', 'd MMMM yyyy', 'HH:mm', 'HH:mm:ss', 'yyyy-MM-dd HH:mm', 'd MMM yyyy HH:mm:ss', 'yyyy-MM-dd HH:mm:ss z', ',', '\u00a0', '#,##0\u00a0%', '\u2212', '×10^', 2],
};

const ALIASES: { [locale: string]: string } = { 'no-NO': 'nb-NO' };

export function i18nOf(flagLocale = 'en_US', timeZone = 'GMT', currency = 'USD'): I18n {
  const given = flagLocale.replace(/_/g, '-').split('-').slice(0, 2).join('-');
  const locale = ALIASES[given] ?? given;
  const lang = locale.split('-')[0]!;
  const out: I18n = { locale, timeZone, currency, dir: ['ar', 'he', 'fa', 'ur'].includes(lang) ? 'rtl' : 'ltr' };
  out['number.currencySymbol'] = new Intl.NumberFormat(locale, { style: 'currency', currency, currencyDisplay: 'narrowSymbol' }).formatToParts(1).find((p) => p.type === 'currency')?.value ?? currency;
  out['number.numberFormat'] = '#,##0.###';
  out['number.currencyFormat'] = '¤#,##0.00';
  const recorded = ORG_LOCALES[locale];
  if (recorded) ORG_KEYS.forEach((key, i) => (out[key] = recorded[i]!));
  else Object.assign(out, computed(locale), { unrecorded: locale });
  return out;
}

function computed(locale: string): I18n {
  const out: I18n = {};
  const number = new Intl.NumberFormat(locale).formatToParts(-1234567.5);
  const part = (type: string) => number.find((p) => p.type === type)?.value;
  out['number.decimalSeparator'] = part('decimal') ?? '.';
  out['number.groupingSeparator'] = part('group') ?? ',';
  const week = new Intl.Locale(locale) as Intl.Locale & { getWeekInfo?(): { firstDay: number }; weekInfo?: { firstDay: number } };
  const firstDay = (week.getWeekInfo?.() ?? week.weekInfo)?.firstDay;
  out.firstDayOfWeek = firstDay ? (firstDay % 7) + 1 : 1;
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
  out['dateTime.shortTimeFormat'] = pattern({ timeStyle: 'short' });
  out['dateTime.mediumTimeFormat'] = pattern({ timeStyle: 'medium' });
  for (const style of ['short', 'medium', 'long'] as const) out[`dateTime.${style}DateTimeFormat`] = `${out[`dateTime.${style}DateFormat`]} ${out['dateTime.shortTimeFormat']}`;
  return out;
}
