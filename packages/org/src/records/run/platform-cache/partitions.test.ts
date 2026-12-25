import { describe, expect, it } from 'vitest';
import { checkKey, checkKeys } from './index.ts';

describe('a Platform Cache key', () => {
  it('is alphanumeric, of 50 characters at most, and one of 10 in a bulk call', () => {
    expect(checkKey('org', 'a1')).toBe('a1');
    expect(() => checkKey('org', 'a-1')).toThrow('Invalid Key, Key cannot be null or empty and must be alphanumeric');
    expect(() => checkKey('org', 'a'.repeat(51))).toThrow('max key length is 50');
    expect(() => checkKeys('session', 'get', Array.from({ length: 11 }, (_, i) => `k${i}`))).toThrow('the input keys size cannot be greater than 10');
  });
});
