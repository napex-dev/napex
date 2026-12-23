import { afterEach, describe, expect, it } from 'vitest';
import { parseAnonymous, parseClass, setParseCache } from '@napex/parser';

/** A parse cache in memory. */
function cacheOf(entries = new Map<string, string>()) {
  return { get: (key: string) => entries.get(key), set: (key: string, value: string) => void entries.set(key, value) };
}

afterEach(() => setParseCache(undefined));

describe('what a process holds of the parses it made', () => {
  // Compiled code is kept for as long as its parse is, so a held parse costs far more than its syntax tree.
  it('holds a class, which every test class that reaches it loads again', () => {
    setParseCache(cacheOf());
    const source = 'public class Held {}';
    expect(parseClass(source, 'Held.cls')).toBe(parseClass(source, 'Held.cls'));
  });

  it('holds no anonymous script, which runs once', () => {
    setParseCache(cacheOf());
    const source = "System.debug('once');";
    const first = parseAnonymous(source, 'once.apex');
    const second = parseAnonymous(source, 'once.apex');
    expect(second).not.toBe(first);
    expect(second).toEqual(first);
  });
});
