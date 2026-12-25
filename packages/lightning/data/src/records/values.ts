// A field's value and displayValue as a UI API record holds them: picklist labels, dates and numbers in the user's locale.
import type { Value } from '@napex/apex-model';
import type { FieldSchema } from '@napex/schema';
import { toAuraJson } from '@napex/apex-classes';
import type { Json } from '../shapes.ts';
import { gap, type Ui } from '../context.ts';

export type FieldValue = { value: Json; displayValue: string | null };

const labelsOf = (field: FieldSchema, text: string): string => field.picklist?.find((p) => p.value === text)?.label ?? text;

export function fieldValueOf(ui: Ui, field: FieldSchema, given: Value, currency?: string): FieldValue {
  if (given === null) return { value: null, displayValue: null };
  const value = toAuraJson(ui.ctx, given);
  const overflows = field.type === 'currency' && decimalsOf(Number(value)) > (field.scale ?? 0);
  return { value: overflows ? String(value) : value, displayValue: displayOf(ui, field, given, value, currency) };
}

const decimalsOf = (n: number): number => String(n).split('.')[1]?.length ?? 0;

function displayOf(ui: Ui, field: FieldSchema, given: Value, value: Json, currency: string | undefined): string | null {
  switch (field.type) {
    case 'picklist':
    case 'combobox':
      return labelsOf(field, String(value));
    case 'multipicklist':
      return String(value).split(';').map((v) => labelsOf(field, v)).join(';');
    case 'date':
    case 'datetime':
      return ui.ctx.toString(ui.ctx.call(given, 'format', []));
    case 'time':
      return timeText(ui, String(value));
    case 'currency':
      return currencyText(ui, field, Number(value), currency);
    case 'address':
    case 'location':
      return gap(ui, `the value of the compound field ${field.name} in a UI API record`);
    default:
      return null;
  }
}

function currencyText(ui: Ui, field: FieldSchema, value: number, currency: string | undefined): string {
  const user = ui.ctx.user();
  const digits = field.scale ?? 0;
  return new Intl.NumberFormat(user.locale.split('_').slice(0, 2).join('-'), { minimumFractionDigits: digits, maximumFractionDigits: digits, style: 'currency', currency: currency ?? user.currency ?? 'USD' }).format(value);
}

function timeText(ui: Ui, value: string): string {
  const { locale } = ui.ctx.user();
  if (locale !== 'en_US') return gap(ui, `the displayValue of a time in the locale ${locale}`);
  return new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'UTC' }).format(new Date(`1970-01-01T${value}`)).replace(/\s/g, ' ');
}
