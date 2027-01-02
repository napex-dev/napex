// What the DML classes share: the records an argument holds, the options given with them, and the save they make.

import { ApexException, NotImplementedError, nullPointer, sobjectOf, type ApexObject, type NativeContext, type Value } from '@napex/apex-model';
import { saveHost } from '../apex-host/index.ts';
import { saveChecked, type RowResult, type SaveOptions, type Verb } from '@napex/org/saving';
import { dmlOptionsOf } from './dml-options.ts';
import type { ResultState } from './database-results.ts';

export function dml(ctx: NativeContext, op: Verb, value: Value, allOrNone: boolean, options?: SaveOptions): RowResult[] {
  return saveChecked(saveHost(ctx), { verb: op, rows: recordsOf(ctx, value), allOrNone, options, ...argumentForm(value) });
}

export function argumentForm(value: Value): { asSObjects?: true; single?: true } {
  if (value?.t === 'Ref' && sobjectOf(value.v)) return { single: true };
  const element = value?.t === 'Ref' ? value.v.type.args?.[0]?.name : undefined;
  return element?.toLowerCase() === 'sobject' ? { asSObjects: true } : {};
}

export function recordsOf(ctx: NativeContext, value: Value): ApexObject[] {
  if (value === null) throw nullPointer();
  if (value.t !== 'Ref') throw new Error(`DML on a ${value.t}`);
  if (sobjectOf(value.v)) return [value.v];
  const items = ctx.items(value);
  if (!items) throw new NotImplementedError(`DML on a ${value.v.type.name}`);
  return items.map((v, i) => {
    if (v === null) throw new ApexException('System.ListException', `DML statement found null SObject at position ${i}`);
    if (v.t !== 'Ref' || !sobjectOf(v.v)) throw new NotImplementedError('DML on a list with an element that is no SObject');
    return v.v;
  });
}

export const OPS: Verb[] = ['insert', 'update', 'upsert', 'delete'];
export const RESULT: Partial<Record<Verb, ResultState['kind']>> = { insert: 'SaveResult', update: 'SaveResult', upsert: 'UpsertResult', delete: 'DeleteResult' };

export function allOrNone(flag: Value | undefined, verb: Verb | 'undelete' | 'merge'): boolean {
  if (flag?.t === 'Boolean') return flag.v;
  if (verb === 'delete' || verb === 'undelete') throw new ApexException('System.NullPointerException', 'Argument 2 cannot be null');
  throw nullPointer();
}

export function dmlOptions(options: Value | undefined): { allOrNone: boolean; options: SaveOptions } {
  if (options === null || options === undefined) throw new ApexException('System.NullPointerException', 'Argument 2 cannot be null');
  const flag = (options as { v: ApexObject }).v.fields.get('optAllOrNone');
  return { allOrNone: flag?.t === 'Boolean' && flag.v, options: dmlOptionsOf(options) };
}
