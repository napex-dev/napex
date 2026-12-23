// Where a published base module differs from an org in a way only its source can change.

/** An org writes a date by the user's pattern (`dd-MM-yyyy`); outside Aura the package asks Intl, which has separators of its own. */
const WRITTEN = `/* napex */(pattern, date) => {
  if (!/^[dMy .\\/-]+$/.test(pattern) || pattern.includes('MMM')) return undefined;
  const of = { d: date.getUTCDate(), M: date.getUTCMonth() + 1, y: date.getUTCFullYear() };
  return pattern.replace(/d+|M+|y+/g, (run) => String(of[run[0]]).padStart(run.length, '0'));
}/* end */`;

const DATE = /(const formatOptions = Object\.assign\(\{\}, utcTimeZone, format\);\s*)displayValue = getDateTimeFormat\(locale, formatOptions\)\.format\(parsedDate\);/;

export function patched(file: string, source: string): string {
  if (!/internationalizationLibrary[/\\]datetime[/\\]dateTimeUtils\.js$/.test(file)) return source;
  return source.replace(DATE, (_, before: string) => `${before}displayValue = (${WRITTEN})(getDateFormatFromStyle(dateStyle, true), parsedDate) ?? getDateTimeFormat(locale, formatOptions).format(parsedDate);`);
}
