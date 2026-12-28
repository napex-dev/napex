import { describe, expect, it } from 'vitest';
import { newState, search, translate } from '../index.ts';

const find = (pattern: string, input: string) => search(undefined, newState(translate(undefined, pattern), input), 'find');

describe('case-insensitive matching no recording settles', () => {
  it.each([
    ['(?i)(é)\\1', 'éÉ'],
    ['(?iu)(.)\\1', 'sſ'],
    ['(?iu)(.)\\1', 'ßẞ'],
  ])('stops with a Gap for the backreference %s over %s', (pattern, input) => {
    expect(() => find(pattern, input)).toThrow(/a case-insensitive backreference over non-ASCII text that differs in case/);
  });
});

describe('a character above U+FFFF under (?i), which JS without the u flag reads as two', () => {
  it.each(['matches', 'find', 'lookingAt'] as const)('stops %s with a Gap, over a region too', (mode) => {
    const matcher = newState(translate(undefined, '(?i).'), 'a😀b');
    Object.assign(matcher, { from: 1, to: 3, next: 1 });
    expect(() => search(undefined, matcher, mode)).toThrow(/above U\+FFFF/);
  });

  it.each(['.', '(?i)abc', '(?i)x*', '(?i)[a-z]+'])('leaves %s open', (pattern) => {
    expect(() => find(pattern, '😀')).not.toThrow();
  });
});
