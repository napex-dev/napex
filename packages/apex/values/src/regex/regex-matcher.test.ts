import { describe, expect, it } from 'vitest';
import { newState, search, translate } from '../index.ts';

const found = (pattern: string) => {
  const matcher = newState(translate(undefined, pattern), 'a');
  return { matcher, hit: search(undefined, matcher, 'find') };
};

describe('Matcher.hitEnd where no recording settles it', () => {
  it.each([
    ['\\R', 'hitEnd and requireEnd of \\R'],
    ['a\\b', 'hitEnd and requireEnd of a pattern with lookaround'],
  ])('stops with a Gap for %s', (pattern, feature) => {
    const { matcher } = found(pattern);
    expect(() => matcher.ends(undefined)).toThrow(feature);
  });

  it('finds in such a pattern as long as hitEnd is not asked', () => {
    expect(found('a\\b').hit).toMatchObject({ index: 0, end: 1 });
  });
});
