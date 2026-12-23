// A custom metadata record has the field's default where its source writes no value; a value written nil stays null (case metadata/031).

import { boolean, findField, string, type NativeContext, type SObjectDescribe, type Value } from '@napex/plugin-api';
import { defaultFormulaValue } from './formula.ts';
import { literalDefault } from './system-fields.ts';

/** The default values of the custom fields that `written`, the field names of a record's source, leaves out. */
export function mdtDefaults(ctx: NativeContext, d: SObjectDescribe, written: readonly string[]): [string, Value][] {
  const given = new Set(written.map((name) => findField(d, name)?.name));
  const defaults: [string, Value][] = [];
  for (const f of d.fields) {
    if (!/__c$/i.test(f.name) || f.formula !== undefined || given.has(f.name)) continue;
    if (f.type === 'boolean') defaults.push([f.name, boolean(f.defaultValue === true)]);
    else if (f.defaultValueFormula !== undefined) defaults.push([f.name, literalDefault(f) ?? defaultFormulaValue(ctx, d, f, null)]);
    else {
      const marked = f.type === 'picklist' ? f.picklist?.find((p) => p.default)?.value : undefined;
      if (marked !== undefined) defaults.push([f.name, string(marked)]);
    }
  }
  return defaults;
}
