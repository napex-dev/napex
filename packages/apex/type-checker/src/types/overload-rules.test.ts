import { describe, expect, it } from 'vitest';
import { NULL, UNKNOWN, atLeastAsSpecific, chooseOverload, named, nativeParamRefused, sobjectType, type Named, type StaticType, type Subtype, type UserClass } from '@napex/apex-type-checker';

const RECORDS = ['account', 'contact'];

function t(spelled: string): StaticType {
  if (spelled === 'null') return NULL;
  if (spelled === '?') return UNKNOWN;
  const [, name, inner] = /^([^<]+)(?:<(.*)>)?$/.exec(spelled)!;
  if (name!.startsWith('class ')) return named(name!.slice(6), [], { name: name!.slice(6) } as UserClass);
  if (RECORDS.includes(name!)) return sobjectType({ name: name! } as Parameters<typeof sobjectType>[0]);
  return named(name!, inner ? inner.split(',').map(t) : []);
}

const PARENTS: Record<string, string[]> = { account: ['sobject'], contact: ['sobject'], set: ['iterable'], list: ['iterable'], child: ['parent'] };

const subtype: Subtype = (a, b) => (a.name === 'mystery' ? 'maybe' : a.name === b.name || PARENTS[a.name]?.includes(b.name) ? 'yes' : 'no');

function choose(overloads: string[], ...args: string[]): string | undefined {
  return chooseOverload(overloads, (o) => o.split(' ').map(t), args.map(t), subtype);
}

describe('specificity of two types', () => {
  const rank = (a: string, b: string) => atLeastAsSpecific(t(a), t(b), subtype);
  it.each([
    ['account', 'object', 'yes'],
    ['account', 'sobject', 'yes'],
    ['sobject', 'account', 'no'],
    ['integer', 'long', 'yes'],
    ['long', 'decimal', 'yes'],
    ['decimal', 'double', 'no'],
    ['string', 'id', 'no'],
    ['set<string>', 'set<object>', 'no'],
    ['set<id>', 'iterable<id>', 'yes'],
    ['list<account>', 'list<sobject>', 'yes'],
    ['list<sobject>', 'list<object>', 'yes'],
    ['mystery', 'account', 'maybe'],
  ])('%s against %s: %s', (a, b, expected) => {
    expect(rank(a, b)).toBe(expected);
  });
});

describe('the overload a call takes', () => {
  it('takes the only one that fits, whatever is known', () => {
    expect(choose(['string'], '?')).toBe('string');
  });

  it('takes the one of the arguments’ own types (cases objects/100, 140)', () => {
    expect(choose(['id', 'string'], 'string')).toBe('string');
    expect(choose(['string', 'account', 'id'], 'id')).toBe('id');
    expect(choose(['sobject', 'account'], 'sobject')).toBe('sobject');
  });

  it('takes the most specific the arguments are subtypes of (cases objects/115-119, 130)', () => {
    expect(choose(['object', 'sobject'], 'account')).toBe('sobject');
    expect(choose(['long', 'decimal'], 'integer')).toBe('long');
    expect(choose(['list<object>', 'list<account>'], 'list<sobject>')).toBe('list<account>');
    expect(choose(['parent', 'child'], 'null')).toBe('child');
  });

  it('gives a declared Object only to Object (cases objects/110-113)', () => {
    expect(choose(['object', 'string'], 'object')).toBe('object');
  });

  it('leaves out what an argument cannot convert to (case objects/121)', () => {
    expect(choose(['object', 'joined'], 'set<id>')).toBe('object');
    expect(choose(['iterable<object>', 'joined'], 'list<account>')).toBe('iterable<object>');
  });

  it('is undecided with an unknown type among several fits', () => {
    expect(choose(['object', 'string'], '?')).toBeUndefined();
  });

  it('is undecided between unrelated parameters', () => {
    expect(choose(['integer', 'string'], 'null')).toBeUndefined();
    expect(choose(['integer long', 'long integer'], 'integer', 'integer')).toBeUndefined();
  });

  it('is undecided where an argument may convert to a more specific parameter', () => {
    expect(choose(['object', 'double'], 'decimal')).toBeUndefined();
    expect(choose(['object', 'account'], 'sobject')).toBeUndefined();
  });
});

describe('the native parameters a declared type does not go to', () => {
  const typeNames = (c: UserClass) => new Set([c.name, 'object', 'comparator']);
  const refused = (declared: string, param: string, isNull = false) => nativeParamRefused(t(declared) as Named, param, isNull, typeNames);

  it.each([
    ['object', 'Object', false],
    ['object', 'String', true],
    ['object', 'T', false],
    ['decimal', 'Double', true],
    ['decimal', 'Decimal', false],
    ['account', 'Id', true],
    ['sobject', 'Id', true],
    ['list<id>', 'Id', true],
    ['id', 'SObject', true],
    ['list<account>', 'SObject', true],
    ['account', 'SObject', false],
    ['id', 'List<Id>', true],
    ['account', 'List<SObject>', true],
    ['list<string>', 'List<Id>', false],
    ['list<account>', 'List<Id>', true],
    ['list<id>', 'List<SObject>', true],
    ['list<account>', 'List<SObject>', false],
    ['class account', 'Id', false],
    ['class decimal', 'Double', false],
  ])('a value of %s for %s: %s', (declared, param, expected) => {
    expect(refused(declared, param)).toBe(expected);
  });

  it.each([
    ['integer', 'Object', false],
    ['object', 'String', true],
    ['datetime', 'String', true],
    ['string', 'String', false],
    ['string', 'Id', false],
    ['id', 'String', false],
    ['location', 'String', true],
    ['string', 'SObject', true],
    ['string', 'List<String>', true],
    ['account', 'String', true],
    ['account', 'Map<Id,SObject>', true],
    ['integer', 'Long', false],
    ['class money', 'Comparator<Object>', false],
    ['class money', 'String', true],
  ])('a null of %s for %s: %s', (declared, param, expected) => {
    expect(refused(declared, param, true)).toBe(expected);
  });
});
