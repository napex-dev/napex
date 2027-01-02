import { describe, expect, it } from 'vitest';
import { indexOfChar, lastIndexOfChar, offsetByCodePoints } from './string-index.ts';

describe('String index methods where no recording settles the answer', () => {
  it.each([[0, 4], [1, 3], [3, -3], [4, -4]])('stops with a Gap for an offset from %i by %i past the last code point', (index, offset) => {
    expect(() => offsetByCodePoints(undefined, 'a😀b', index, offset)).toThrow('past the last code point');
  });

  it.each([0xd83d, 0xde00, 0x1f600, 0x110000])('stops with a Gap for a search for the character %i', (code) => {
    expect(() => indexOfChar(undefined, 'a😀b', code)).toThrow(`the character ${code}`);
    expect(() => lastIndexOfChar(undefined, 'a😀b', code)).toThrow(`the character ${code}`);
  });
});
