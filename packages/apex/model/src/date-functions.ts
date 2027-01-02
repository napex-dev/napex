// SOQL date functions as the query shape carries them: one path segment, `CALENDAR_YEAR(CloseDate)` or `DAY_ONLY(convertTimezone(CreatedDate))`, in the place of a field path (cases soql/567-573, compile/329).

const DATE_FUNCTIONS = [
  'calendar_month', 'calendar_quarter', 'calendar_year', 'day_in_month', 'day_in_week', 'day_in_year', 'day_only',
  'fiscal_month', 'fiscal_quarter', 'fiscal_year', 'hour_in_day', 'week_in_month', 'week_in_year',
] as const;

export type DateFunction = (typeof DATE_FUNCTIONS)[number];

export interface DateCall {
  fn: DateFunction;
  path: string[];
  converted: boolean;
}

const CALL = new RegExp(`^(${DATE_FUNCTIONS.join('|')})\\((converttimezone\\()?([^()]+)\\)+$`, 'i');

export const isDateFunction = (name: string): boolean => (DATE_FUNCTIONS as readonly string[]).includes(name.toLowerCase());

export function dateFunctionOf(path: readonly string[]): DateCall | undefined {
  if (path.length !== 1 || !path[0]!.endsWith(')')) return undefined;
  const m = CALL.exec(path[0]!);
  return m ? { fn: m[1]!.toLowerCase() as DateFunction, path: m[3]!.split('.'), converted: !!m[2] } : undefined;
}

export const dateCallPath = ({ fn, path, converted }: DateCall): string[] => [`${fn.toUpperCase()}(${converted ? `convertTimezone(${path.join('.')})` : path.join('.')})`];

export function overField(path: string[], change: (path: string[]) => string[]): string[] {
  const call = dateFunctionOf(path);
  return call ? dateCallPath({ ...call, path: change(call.path) }) : change(path);
}

export function dateCallRefusal({ fn }: DateCall, field: { name: string; type: string }): string | undefined {
  const type = field.type.toLowerCase();
  const name = fn.toUpperCase();
  if (fn === 'hour_in_day') return type === 'datetime' || type === 'time' ? undefined : `only datetime and time fields support: ${name}`;
  if (type !== 'date' && type !== 'datetime') return `field ${field.name} does not support date function ${name}`;
  return fn === 'day_only' && type === 'date' ? `only datetime fields support: ${name}` : undefined;
}

export function dateGroupingRefusal({ fn, converted }: DateCall, field: { name: string; type: string }): string | undefined {
  const type = field.type.toLowerCase();
  const other = fn === 'hour_in_day' ? 'time' : 'date';
  if (type !== other && type !== 'datetime') return `Only ${other} or datetime fields can use date aggregate function (${fn.toUpperCase()}): ${field.name}`;
  return converted && type === 'date' ? 'Only datetime fields can use timezone conversion' : undefined;
}
