import { describe, expect, it } from 'vitest';
import { atLeastAsSpecific, chooseOverload, type TypeView } from '@napex/types';

interface T {
  name: string;
  args: T[];
}

/** `list<account>` */
function t(spelled: string): T {
  const [, name, inner] = /^([^<]+)(?:<(.*)>)?$/.exec(spelled)!;
  return { name: name!, args: inner ? inner.split(',').map(t) : [] };
}

const PARENTS: Record<string, string[]> = { account: ['sobject'], contact: ['sobject'], set: ['iterable'], list: ['iterable'], child: ['parent'] };

const view: TypeView<T> = {
  name: (x) => x.name,
  args: (x) => x.args,
  sobject: (x) => x.name === 'account' || x.name === 'contact',
  subtype: (a, b) => (a.name === 'mystery' ? 'maybe' : a.name === b.name || PARENTS[a.name]?.includes(b.name) ? 'yes' : 'no'),
};

/** The overload taken, each written as its parameter types; `null` is the literal, `?` a type that is not known. */
function choose(overloads: string[], ...args: string[]): string | undefined {
  return chooseOverload(
    overloads,
    (o) => o.split(' ').map(t),
    args.map((a) => (a === 'null' ? null : a === '?' ? undefined : t(a))),
    view,
  );
}

describe('specificity of two types', () => {
  const rank = (a: string, b: string) => atLeastAsSpecific(t(a), t(b), view);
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
