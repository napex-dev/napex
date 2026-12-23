// A field's `value` and `displayValue` as a record of the UI API holds them: picklist labels, dates and numbers in the user's locale.
// An en_US date and time reads as in the getRecord test data of trailheadapps/lwc-recipes; the other formatted texts are not recorded.

import type { Value } from '@napex/plugin-api';
import type { FieldSchema } from '@napex/mirror';
import { toAuraJson } from '@napex/stdlib';
import type { Json } from '../live-org.ts';
import { gap, type Ui } from './context.ts';

export type FieldValue = { value: Json; displayValue: string | null };

const labelsOf = (field: FieldSchema, text: string): string => field.picklist?.find((p) => p.value === text)?.label ?? text;

export function fieldValueOf(ui: Ui, field: FieldSchema, given: Value, currency?: string): FieldValue {
  if (given === null) return { value: null, displayValue: null };
  const value = toAuraJson(ui.ctx, given);
  return { value, displayValue: displayOf(ui, field, given, value, currency) };
}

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
    case 'int':
    case 'double':
    case 'percent':
    case 'currency':
      return numberText(ui, field, Number(value), currency);
    case 'address':
    case 'location':
      return gap(ui, `the value of the compound field ${field.name} in a UI API record`);
    default:
      return null;
  }
}

function numberText(ui: Ui, field: FieldSchema, value: number, currency: string | undefined): string {
  const user = ui.ctx.user();
  const locale = user.locale.split('_').slice(0, 2).join('-');
  const digits = field.type === 'int' ? 0 : (field.scale ?? 0);
  const options: Intl.NumberFormatOptions = { minimumFractionDigits: digits, maximumFractionDigits: digits };
  if (field.type === 'currency') return new Intl.NumberFormat(locale, { ...options, style: 'currency', currency: currency ?? user.currency ?? 'USD' }).format(value);
  const text = new Intl.NumberFormat(locale, options).format(value);
  return field.type === 'percent' ? `${text}%` : text;
}
