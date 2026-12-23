// SOQL date functions as the query shape carries them: one path segment, `CALENDAR_YEAR(CloseDate)`, in the place of a field path.

export type DateFunction = 'calendar_year' | 'fiscal_year';

/** The function and the field path inside a segment such as `CALENDAR_YEAR(CloseDate)` or `CALENDAR_YEAR(Opportunity.CloseDate)`; undefined for a plain field path. */
export function dateFunctionOf(path: readonly string[]): { fn: DateFunction; path: string[] } | undefined {
  if (path.length !== 1) return undefined;
  const m = /^(calendar_year|fiscal_year)\((.+)\)$/i.exec(path[0]!);
  return m ? { fn: m[1]!.toLowerCase() as DateFunction, path: m[2]!.split('.') } : undefined;
}
