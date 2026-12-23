// Mapper: the relative date literals of a WHERE (`YESTERDAY`, `NEXT_N_WEEKS:2`), each as a span of units from the current one (SOQL Reference, "Date Literals").

import type * as A from '../ast.ts';

const OFFSETS: Record<string, number> = { YESTERDAY: -1, TODAY: 0, TOMORROW: 1, LAST: -1, THIS: 0, NEXT: 1 };
const unitOf = (plural: string): A.SoqlPeriodUnit => plural.toLowerCase().replace(/s$/, '') as A.SoqlPeriodUnit;

/** Undefined for a literal not built: the fiscal ones depend on the org's fiscal year, and the documentation of `LAST_N_YEARS:n` contradicts itself. */
export function mapSoqlDateLiteral(written: string): A.SoqlValue | undefined {
  const name = written.toUpperCase().replace(/\s/g, '');
  const [word, count] = name.split(':') as [string, string?];
  const n = count === undefined ? undefined : Number(count);
  const span = (unit: A.SoqlPeriodUnit, from: number, to = from): A.SoqlValue => ({ kind: 'period', name, unit, from, to });
  if (n === undefined) {
    const day = /^(YESTERDAY|TODAY|TOMORROW)$/.exec(word);
    if (day) return span('day', OFFSETS[word]!);
    const near = /^(LAST|THIS|NEXT)_(WEEK|MONTH|QUARTER|YEAR)$/.exec(word);
    if (near) return span(unitOf(near[2]!), OFFSETS[near[1]!]!);
    if (word === 'LAST_90_DAYS') return { kind: 'lastNDays', days: 90 };
    if (word === 'NEXT_90_DAYS') return span('day', 1, 90);
    return undefined;
  }
  if (!Number.isSafeInteger(n) || n < 0) return undefined;
  if (word === 'LAST_N_DAYS') return { kind: 'lastNDays', days: n };
  const ago = /^N_(DAYS|WEEKS|MONTHS|QUARTERS|YEARS)_AGO$/.exec(word);
  if (ago && n > 0) return span(unitOf(ago[1]!), -n);
  const next = /^NEXT_N_(DAYS|WEEKS|MONTHS|QUARTERS|YEARS)$/.exec(word);
  if (next && n > 0) return span(unitOf(next[1]!), 1, n);
  const last = /^LAST_N_(WEEKS|MONTHS|QUARTERS)$/.exec(word);
  if (last && n > 0) return span(unitOf(last[1]!), -n, -1);
  return undefined;
}
