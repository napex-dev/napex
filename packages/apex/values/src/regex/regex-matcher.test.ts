import { describe, expect, it } from 'vitest';
import { newState, search, translate } from '../index.ts';
import { setRegion } from './regex-matcher.ts';

const found = (pattern: string) => {
  const matcher = newState(translate(undefined, pattern), 'a');
  return { matcher, hit: search(undefined, matcher, 'find') };
};

describe('Matcher.hitEnd where no recording settles it', () => {
  it('stops with a Gap for \\R', () => {
    const { matcher } = found('\\R');
    expect(() => matcher.ends(undefined)).toThrow('hitEnd and requireEnd of \\R');
  });

  it('stops with a Gap for \\G after a search that found nothing', () => {
    const { matcher } = found('\\Gb');
    expect(() => search(undefined, matcher, 'lookingAt')).toThrow('\\G after a search that found nothing');
  });
});

describe('a region with transparent, non-anchoring bounds', () => {
  const inRegion = (pattern: string, input: string, from: number, to: number) => {
    const matcher = newState(translate(undefined, pattern), input);
    setRegion(matcher, from, to);
    Object.assign(matcher, { transparent: true, anchoring: false });
    return matcher;
  };

  it('ends a match at the end of the region in a long input', { timeout: 2000 }, () => {
    const matcher = inRegion('(?s).+', '1 '.repeat(150_000), 0, 131_072);
    expect(search(undefined, matcher, 'find')).toMatchObject({ index: 0, end: 131_072 });
    expect(search(undefined, matcher, 'find')).toBeNull();
  });

  it('gives the places of the input, not of the region', () => {
    expect(search(undefined, inRegion('(a)b', 'ab ab ab', 2, 6), 'find')).toMatchObject({ index: 3, end: 5, spans: [[3, 5], [3, 4]] });
  });

  it('still sees the text outside the region through a lookahead', () => {
    expect(search(undefined, inRegion('a(?=b)', 'ab', 0, 1), 'find')).toMatchObject({ index: 0, end: 1 });
  });

  it('keeps what a possessive repeat took up to the end of the region', () => {
    expect(search(undefined, inRegion('a++(?=b)', 'aaab', 0, 3), 'find')).toMatchObject({ index: 0, end: 3 });
    expect(search(undefined, inRegion('a++(?=a)', 'aaab', 0, 2), 'find')).toMatchObject({ index: 0, end: 2 });
  });

  it('forgets a group of an attempt it gave up', () => {
    expect(search(undefined, inRegion('(?:(a)b|ac)(?=d)', 'acd', 0, 2), 'find')).toMatchObject({ end: 2, groups: ['ac', undefined] });
  });
});
