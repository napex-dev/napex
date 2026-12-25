import { describe, expect, it } from 'vitest';
import { translate } from '../index.ts';

describe('a backreference Java fails on where JS matches empty (case tests/Tst_Q90Text)', () => {
  it.each(['(a)|b\\1', '(a)?b\\1', '(?:(a)|b)\\1c', '(?<n>a)|b\\k<n>', '(a)|\\1', '(?!(a))x\\1', '(a\\1)'])('stops with a Gap: %s', (pattern) => {
    expect(() => translate(undefined, pattern)).toThrow(/a group that may have captured nothing/);
  });

  it.each(['(a)\\1', '(a*)b\\1', '(["\'])(.*?)\\1', '<(\\w+)>x?</\\1>', '(a)\\1|b', '(?:(a)\\1)?', '((a)b)\\2', 'x++(a)\\1', '(?=(a))\\1', '[1](a)\\1', '(a)|b', '\\1(a)'])('translates: %s', (pattern) => {
    expect(() => translate(undefined, pattern)).not.toThrow();
  });
});
