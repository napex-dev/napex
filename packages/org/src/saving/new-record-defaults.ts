// The values a new record starts with when it is asked for with its defaults (cases sobjects/110-112).

import { Decimal, boolean, decimal, fieldValue, findField, setField, sobjectOf, string, type ApexObject, type FieldDescribe, type RecordType, type SObjectDescribe, type Value } from '@napex/apex-model';
import { defaultFormulaValue, emptyRollupValue, fillFormulas } from '../formulas/index.ts';
import { runningUserId } from '../records/index.ts';
import { newDefaultsOf } from './order-of-execution/choose-plan.ts';
import type { SaveHost } from './save-host.ts';
import { fillMarkedDefaults } from './order-of-execution/record-type-defaults.ts';

export function loadFieldDefaults(host: Pick<SaveHost, 'run' | 'formulas' | 'sobject'>, record: Value, chosen: RecordType | null | undefined): void {
  const s = sobjectOf((record as { v: ApexObject }).v)!;
  const d = s.describe;
  for (const f of d.fields) {
    const v = defaultOf(host, d, f, chosen);
    if (v !== undefined) setField(s, f, fieldValue(d, f, v));
  }
  fillMarkedDefaults(d, s.fields, chosen);
  for (const [name, v] of Object.entries(newDefaultsOf(host, d.name))) {
    const f = findField(d, name);
    if (f && !s.fields.has(f.name.toLowerCase())) setField(s, f, fieldValue(d, f, v));
  }
  for (const f of d.fields) {
    const v = f.rollup ? emptyRollupValue(f) : null;
    if (v !== null) s.fields.set(f.name.toLowerCase(), { name: f.name, value: v });
  }
  fillFormulas(host.formulas, s);
}

function defaultOf(host: Pick<SaveHost, 'run' | 'formulas'>, d: SObjectDescribe, f: FieldDescribe, recordType: RecordType | null | undefined): Value | undefined {
  const raw = f.defaultValue ?? f.defaultValueFormula;
  if (raw === undefined) {
    const fromDescribe = host.run.store.records.describeDefault(f, runningUserId(host.run));
    if (fromDescribe !== undefined) return fromDescribe;
  }
  if (raw === undefined || raw === null || raw === '') return undefined;
  if (typeof raw === 'boolean') return boolean(raw);
  if (typeof raw === 'number') return decimal(Decimal.parse(String(raw)));
  if (f.defaultValue !== undefined) return string(raw);
  const text = raw.trim();
  const quoted = /^'(.*)'$/s.exec(text);
  if (quoted) return string(quoted[1]!.replace(/\\'/g, "'"));
  if (/^(true|false)$/i.test(text)) return boolean(text.toLowerCase() === 'true');
  if (/^-?\d+(\.\d+)?$/.test(text)) return decimal(Decimal.parse(text));
  return defaultFormulaValue(host.formulas, d, f, recordType) ?? undefined;
}
