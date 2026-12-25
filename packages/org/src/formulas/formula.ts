// Formula fields: a formula field's value for a stored record or an SObject value (docs/explanation/design/data.md).
import {
  NotImplementedError,
  sobjectOf,
  string,
  type FieldDescribe,
  type RecordType,
  type SObjectDescribe,
  type SObjectState,
  type Value,
} from '@napex/apex-model';
import type { StoredRecord } from '../records/index.ts';
import { composedValue } from './composed-fields.ts';
import { byId, evaluate, fieldValue, rollupValue, slotValue, storedSource, type FormulaSource } from './formula-eval.ts';
import type { FormulaHost } from './formula-host.ts';

export function storedFieldValue(host: FormulaHost, r: StoredRecord, f: FieldDescribe): Value {
  const composed = composedValue(host, r, f);
  if (composed !== undefined) return composed;
  return f.formula || f.rollup ? fieldValue(host, storedSource(host, r), f, 0) : slotValue(host, r.describe, r.fields, r.deleted, f);
}

export function defaultFormulaValue(host: FormulaHost, d: SObjectDescribe, f: FieldDescribe, recordType: RecordType | null | undefined): Value {
  const what = `the default value of ${d.name}.${f.name}`;
  const typeSource = recordType === undefined ? undefined : recordTypeSource(host, what, recordType);
  const value = evaluate(host, { describe: d, stored: () => null, parent: () => undefined }, { ...f, formula: f.defaultValueFormula }, 0, { what, sources: typeSource && { $recordtype: typeSource } });
  if (value?.t !== 'String' || !/^(multi)?picklist$/.test(f.type)) return value;
  if (f.type === 'picklist' && f.picklist?.some((p) => p.value === value.v)) return value;
  if (f.type === 'picklist' && f.picklist && defaultReadsRecordType(f)) return null;
  throw new NotImplementedError(`${what}: a formula that gives '${value.v}' for a ${f.type}`, host.loc);
}

export const defaultReadsRecordType = (f: FieldDescribe): boolean => /\$RecordType\b/i.test(f.defaultValueFormula ?? '');

function recordTypeSource(host: FormulaHost, what: string, recordType: RecordType | null): FormulaSource | undefined {
  const describe = host.run.host.sobject('RecordType');
  if (!describe) return undefined;
  const known: Record<string, string | undefined> = { name: recordType?.name, developername: recordType?.developerName, id: recordType?.id?.slice(0, 15) };
  return {
    describe,
    stored: (f) => {
      const key = f.name.toLowerCase();
      const text = known[key];
      if (!(key in known) || (recordType && text === undefined)) throw new NotImplementedError(`${what}: $RecordType.${f.name}`, host.loc);
      return text === undefined ? null : string(text);
    },
    parent: () => undefined,
  };
}

export function sobjectSource(host: FormulaHost, s: SObjectState): FormulaSource {
  return {
    describe: s.describe,
    stored: (f) => {
      if (f.type === 'address') throw new NotImplementedError(`a formula over an SObject that reads ${s.describe.name}.${f.name}`, host.loc);
      return s.fields.get(f.name.toLowerCase())?.value ?? null;
    },
    rollup: (f) => {
      const held = s.fields.get(f.name.toLowerCase());
      const id = s.fields.get('id')?.value;
      if (held) return held.value;
      return id?.t === 'String' ? rollupValue(host, id.v, f) : null;
    },
    parent: (lookup) => {
      const fromId = byId(host, s.fields.get(lookup.name.toLowerCase())?.value ?? null);
      if (fromId) return fromId;
      const held = lookup.relationshipName ? s.parents.get(lookup.relationshipName.toLowerCase())?.value : null;
      const parent = held?.t === 'Ref' ? sobjectOf(held.v) : undefined;
      return parent ? sobjectSource(host, parent) : undefined;
    },
  };
}

export function fillFormulas(host: FormulaHost, s: SObjectState, tolerant = false): void {
  const src = sobjectSource(host, s);
  const unmade = new Map(s.unmade);
  const compute = (f: FieldDescribe): Value => {
    const key = f.name.toLowerCase();
    try {
      const value = evaluate(host, src, f, 0, { trim: true });
      unmade.delete(key);
      return value;
    } catch (err) {
      if (!tolerant || !(err instanceof NotImplementedError)) throw err;
      s.fields.delete(key);
      unmade.set(key, err.feature);
      return null;
    }
  };
  const values = s.describe.fields.filter((f) => f.formula).map((f) => ({ f, value: compute(f) }));
  for (const { f, value } of values) if (value !== null) s.fields.set(f.name.toLowerCase(), { name: f.name, value });
  if (unmade.size) s.unmade = unmade;
  else delete s.unmade;
}

export function recalculate(host: FormulaHost, states: readonly SObjectState[]): void {
  const results = states.map((s) => {
    const src = sobjectSource(host, s);
    return s.describe.fields.filter((f) => f.formula).map((f) => ({ f, value: evaluate(host, src, f, 0, { trim: true }) }));
  });
  for (const [i, s] of states.entries()) {
    for (const { f, value } of results[i]!) s.fields.set(f.name.toLowerCase(), { name: f.name, value });
  }
}
