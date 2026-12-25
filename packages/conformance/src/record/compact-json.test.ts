import { describe, expect, it } from 'vitest';
import { compactJson } from './compact-json.ts';

describe('the text of a large recording', () => {
  const long = 'x'.repeat(1000);

  it('keeps what fits on one line', () => {
    expect(compactJson({ a: 1, b: [null, 'two'] })).toBe('{"a":1,"b":[null,"two"]}');
  });

  it('spreads out only what is too long', () => {
    expect(compactJson({ long, small: { a: [1, 2] }, other: long })).toBe(`{\n  "long": "${long}",\n  "small": {"a":[1,2]},\n  "other": "${long}"\n}`);
  });

  it('reads back as the same value, with its keys in order', () => {
    const value = { b: [long, { z: long, a: null }], a: undefined, text: 'line\n"quoted"', empty: {}, none: [], list: [[long], [long]] };
    expect(JSON.stringify(JSON.parse(compactJson(value)))).toBe(JSON.stringify(value));
  });
});
