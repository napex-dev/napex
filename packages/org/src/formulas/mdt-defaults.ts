// A custom metadata record has the field's default where its source writes no value; a value written nil stays null (case metadata/031).

import { boolean, findField, string, type SObjectDescribe, type Value } from '@napex/apex-model';
import { defaultFormulaValue } from './formula.ts';
import { literalDefault } from '../records/index.ts';
import type { FormulaHost } from './formula-host.ts';

export function mdtDefaults(host: FormulaHost, d: SObjectDescribe, written: readonly string[]): [string, Value][] {
  const given = new Set(written.map((name) => findField(d, name)?.name));
  const defaults: [string, Value][] = [];
  for (const f of d.fields) {
    if (!/__c$/i.test(f.name) || f.formula !== undefined || given.has(f.name)) continue;
    if (f.type === 'boolean') defaults.push([f.name, boolean(f.defaultValue === true)]);
    else if (f.defaultValueFormula !== undefined) defaults.push([f.name, literalDefault(f) ?? defaultFormulaValue(host, d, f, null)]);
    else {
      const marked = f.type === 'picklist' ? f.picklist?.find((p) => p.default)?.value : undefined;
      if (marked !== undefined) defaults.push([f.name, string(marked)]);
    }
  }
  return defaults;
}
