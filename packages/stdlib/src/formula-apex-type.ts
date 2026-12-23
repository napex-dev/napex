// An Apex class as the context type of a formula (`Formula.builder().withType(MyClass.class)`, cases formulaeval/007, 008, 015): a formula reads the global instance fields and properties of a global class, and a field typed as an SObject is a parent record.

import { NotImplementedError, sobjectOf, type ApexObject, type ApexType, type FieldDescribe, type NativeContext, type SObjectDescribe, type UserField, type Value } from '@napex/plugin-api';
import type { FormulaSource } from './formula-eval.ts';
import { sobjectSource } from './formula.ts';

/** The formula type of the Apex types a formula can read directly; an SObject type is a parent record. */
const SCALAR: Record<string, string> = {
  string: 'string',
  id: 'id',
  integer: 'int',
  long: 'double',
  decimal: 'double',
  double: 'double',
  boolean: 'boolean',
  date: 'date',
  datetime: 'datetime',
  time: 'time',
};

/** What a formula sees of a class: its global members as the fields of an object, and the names of those it cannot read. */
export interface ApexContext {
  describe: SObjectDescribe;
  unreadable: ReadonlySet<string>;
}

function fieldOf(ctx: NativeContext, member: UserField): FieldDescribe | undefined {
  const scalar = SCALAR[member.type.name.toLowerCase()];
  if (scalar && !member.type.args.length) return { name: member.name, type: scalar };
  const parent = member.type.args.length ? undefined : ctx.sobject(member.type.name);
  return parent ? { name: member.name, type: 'reference', referenceTo: [parent.name], relationshipName: member.name } : undefined;
}

function globalMembers(ctx: NativeContext, type: ApexType): UserField[] {
  const blank = ctx.blankObject(type);
  if (blank?.t !== 'Ref') throw new NotImplementedError(`a formula over the class ${type.name}, which cannot be instantiated`, ctx.loc);
  return (ctx.userFields(blank.v) ?? []).filter((m) => m.global);
}

/** The context of a global class: its readable members as fields. */
export function apexContext(ctx: NativeContext, type: ApexType): ApexContext {
  const fields: FieldDescribe[] = [];
  const unreadable = new Set<string>();
  for (const member of globalMembers(ctx, type)) {
    const field = fieldOf(ctx, member);
    if (field) fields.push(field);
    else unreadable.add(member.name.toLowerCase());
  }
  return { describe: { name: type.name, fields }, unreadable };
}

/** An object of the class as the source of a formula's values. */
export function apexSource(ctx: NativeContext, context: ApexContext, obj: ApexObject): FormulaSource {
  const members = new Map((ctx.userFields(obj) ?? []).filter((m) => m.global).map((m) => [m.name.toLowerCase(), m]));
  const read = (name: string): Value => members.get(name.toLowerCase())?.get() ?? null;
  return {
    describe: context.describe,
    stored: (f) => read(f.name),
    parent: (lookup) => {
      const value = read(lookup.name);
      const record = value?.t === 'Ref' ? sobjectOf(value.v) : undefined;
      return record ? sobjectSource(ctx, record) : undefined;
    },
  };
}
