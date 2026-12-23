// Formula fields (docs/explanation/design/data.md): a formula field's value, for a stored record (SOQL reads it) or an
// SObject value (Formula.recalculateFormulas), evaluated by formula-eval.ts from the mirror's formula text.

import {
  NotImplementedError,
  boolean,
  definePlugin,
  findField,
  nullPointer,
  sobjectOf,
  string,
  type FieldDescribe,
  type NativeContext,
  type RecordType,
  type SObjectDescribe,
  type SObjectState,
  type Value,
} from '@napex/plugin-api';
import { addressValue } from './address.ts';
import { unmadeFields } from './auto-number.ts';
import type { StoredRecord } from './org-store.ts';
import { derivedEmailMessageName } from './email-message-name.ts';
import { derivedFolderName } from './email-template-folders.ts';
import { byId, evaluate, fieldValue, storedSource, type FormulaSource } from './formula-eval.ts';
import { rollupValue } from './rollup.ts';

/** The value of a field of a stored record: computed if it is a formula field (SOQL reads this). */
export function storedFieldValue(ctx: NativeContext, r: StoredRecord, f: FieldDescribe): Value {
  // IsDeleted is the record's recycle-bin state, not a stored checkbox (#56).
  if (f.name === 'IsDeleted' && f.type === 'boolean') return boolean(r.deleted);
  if (f.nameField && f.name === 'Name' && findField(r.describe, 'LastName') && !r.fields.has('name')) return personName(r);
  const emailName = derivedEmailMessageName(r, f);
  if (emailName !== undefined) return emailName;
  const folder = derivedFolderName(r, f);
  if (folder !== undefined && !r.fields.has('foldername')) return folder;
  if (f.autoNumber) {
    const gap = unmadeFields(r.describe, r.id, r.fields)?.get(f.name.toLowerCase());
    if (gap) throw new NotImplementedError(gap, ctx.loc);
  }
  if (f.type === 'address') return addressValue(ctx, r.describe, f.name, (name) => r.fields.get(name.toLowerCase())?.value ?? null);
  return fieldValue(ctx, storedSource(ctx, r), f, 0);
}

/**
 * A field's default formula (`Today() + 7`, `$RecordType.Name`) over a new record that holds nothing else. `recordType` is the record's: null when it has none, and
 * undefined when it is not known, so that a default that reads it is a Gap. A picklist takes the value only if it is one of its own, letter for letter;
 * any other name of a record type leaves it blank, a restricted picklist too (cases dml/359, 360). Another formula's unlisted value, and a multi-select picklist, are a Gap.
 */
export function defaultFormulaValue(ctx: NativeContext, d: SObjectDescribe, f: FieldDescribe, recordType: RecordType | null | undefined): Value {
  const what = `the default value of ${d.name}.${f.name}`;
  const typeSource = recordType === undefined ? undefined : recordTypeSource(ctx, what, recordType);
  const value = evaluate(ctx, { describe: d, stored: () => null, parent: () => undefined }, { ...f, formula: f.defaultValueFormula }, 0, { what, sources: typeSource && { $recordtype: typeSource } });
  if (value?.t !== 'String' || !/^(multi)?picklist$/.test(f.type)) return value;
  if (f.type === 'picklist' && f.picklist?.some((p) => p.value === value.v)) return value;
  if (f.type === 'picklist' && f.picklist && defaultReadsRecordType(f)) return null;
  throw new NotImplementedError(`${what}: a formula that gives '${value.v}' for a ${f.type}`, ctx.loc);
}

/** Whether a field's default formula reads `$RecordType`: what is recorded of a picklist's default formula is recorded of these. */
export const defaultReadsRecordType = (f: FieldDescribe): boolean => /\$RecordType\b/i.test(f.defaultValueFormula ?? '');

/** `$RecordType` in a default value: the record type's master label, developer name and Id of 15 characters, in every language (cases dml/359, tests/Tst_RecordTypeDefaultLanguage); each blank without a record type. */
function recordTypeSource(ctx: NativeContext, what: string, recordType: RecordType | null): FormulaSource | undefined {
  const describe = ctx.sobject('RecordType');
  if (!describe) return undefined;
  const known: Record<string, string | undefined> = { name: recordType?.name, developername: recordType?.developerName, id: recordType?.id?.slice(0, 15) };
  return {
    describe,
    stored: (f) => {
      const key = f.name.toLowerCase();
      const text = known[key];
      if (!(key in known) || (recordType && text === undefined)) throw new NotImplementedError(`${what}: $RecordType.${f.name}`, ctx.loc);
      return text === undefined ? null : string(text);
    },
    parent: () => undefined,
  };
}

/** The Name of a person record (Contact, Lead) is its FirstName and LastName joined; with no FirstName, the LastName. Only that is recorded: the org may add Salutation, MiddleName or Suffix, which no case shows. */
function personName(r: StoredRecord): Value {
  const part = (n: string) => r.fields.get(n)?.value;
  const parts = [part('firstname'), part('lastname')].filter((v): v is Extract<Value, { t: 'String' }> => v?.t === 'String' && v.v !== '');
  return parts.length ? string(parts.map((p) => p.v).join(' ')) : null;
}

/** An SObject value's own fields; a parent through its lookup Id, else the parent record it holds. */
export function sobjectSource(ctx: NativeContext, s: SObjectState): FormulaSource {
  return {
    describe: s.describe,
    stored: (f) => s.fields.get(f.name.toLowerCase())?.value ?? null,
    // A roll-up the value holds is read as held; one it lacks is the saved record's, if it has an Id (case soql/128).
    rollup: (f) => {
      const held = s.fields.get(f.name.toLowerCase());
      const id = s.fields.get('id')?.value;
      if (held) return held.value;
      return id?.t === 'String' ? rollupValue(ctx, id.v, f, (c, cf) => fieldValue(ctx, storedSource(ctx, c), cf, 0)) : null;
    },
    parent: (lookup) => {
      const fromId = byId(ctx, s.fields.get(lookup.name.toLowerCase())?.value ?? null);
      if (fromId) return fromId;
      const held = lookup.relationshipName ? s.parents.get(lookup.relationshipName.toLowerCase())?.value : null;
      const parent = held?.t === 'Ref' ? sobjectOf(held.v) : undefined;
      return parent ? sobjectSource(ctx, parent) : undefined;
    },
  };
}

/** A new record's formula fields, set where they have a value (case sobjects/111: `newSObject(null, true)`). */
export function fillFormulas(ctx: NativeContext, s: SObjectState, tolerant = false): void {
  const src = sobjectSource(ctx, s);
  // A trigger's copy leaves a formula the run cannot evaluate unset, as before triggers saw formulas at all: a Gap there would stop every trigger of the object.
  const compute = (f: FieldDescribe): Value => {
    try {
      return evaluate(ctx, src, f, 0, { trim: true });
    } catch (err) {
      if (tolerant && err instanceof NotImplementedError) return null;
      throw err;
    }
  };
  const values = s.describe.fields.filter((f) => f.formula).map((f) => ({ f, value: compute(f) }));
  for (const { f, value } of values) if (value !== null) s.fields.set(f.name.toLowerCase(), { name: f.name, value });
}

/** Every formula field of each SObject, computed in place (Formula.recalculateFormulas). */
function recalculate(ctx: NativeContext, list: Value): void {
  if (list === null) throw nullPointer();
  const items = list.t === 'Ref' ? (list.v.native as { items?: Value[] } | undefined)?.items : undefined;
  if (!items) throw new NotImplementedError('Formula.recalculateFormulas of a value that is not a list', ctx.loc);
  const states: SObjectState[] = [];
  for (const item of items) {
    if (item === null) throw nullPointer();
    const s = item.t === 'Ref' ? sobjectOf(item.v) : undefined;
    if (!s) throw new NotImplementedError('Formula.recalculateFormulas of a list that holds a non-SObject', ctx.loc);
    states.push(s);
  }
  // Every value first, then the writes: a formula that fails leaves every record as it was.
  const results = states.map((s) => {
    const src = sobjectSource(ctx, s);
    return s.describe.fields.filter((f) => f.formula).map((f) => ({ f, value: evaluate(ctx, src, f, 0, { trim: true }) }));
  });
  for (const [i, s] of states.entries()) {
    // Written past readOnly: the org recalculates formulas of records it will not let Apex edit.
    for (const { f, value } of results[i]!) s.fields.set(f.name.toLowerCase(), { name: f.name, value });
  }
}

export const formulaPlugin = definePlugin({
  name: 'stdlib/formula',
  register(r) {
    r.defineClass('Formula', {
      namespace: 'System',
      statics: {
        recalculateFormulas: [
          {
            params: ['List<SObject>'],
            returns: 'List<System.FormulaRecalcResult>',
            impl: (ctx, [list]) => {
              recalculate(ctx, list ?? null);
              const out = ctx.construct({ name: 'List', args: [{ name: 'System.FormulaRecalcResult', args: [] }] }, []);
              const n = list?.t === 'Ref' ? ((list.v.native as { items: Value[] }).items.length) : 0;
              for (let i = 0; i < n; i++) ctx.call(out, 'add', [ctx.newObject({ name: 'System.FormulaRecalcResult', args: [] }, {})]);
              return out;
            },
          },
        ],
      },
    });
    r.defineClass('FormulaRecalcResult', {
      namespace: 'System',
      instance: {
        isSuccess: { params: [], returns: 'Boolean', impl: () => boolean(true) },
        getErrors: {
          params: [],
          returns: 'List<System.FormulaRecalcFieldError>',
          impl: (ctx) => ctx.construct({ name: 'List', args: [{ name: 'System.FormulaRecalcFieldError', args: [] }] }, []),
        },
      },
    });
    r.defineClass('FormulaRecalcFieldError', { namespace: 'System' });
  },
});
