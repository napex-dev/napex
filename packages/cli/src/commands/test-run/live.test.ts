import { stripVTControlCharacters } from 'node:util';
import { describe, expect, it } from 'vitest';
import { barOf, shareDone } from './live.ts';

const classes = [{ target: 'Slow', expectedMs: 900 }, { target: 'Quick', expectedMs: 100 }];

describe('the share of a run that is done', () => {
  it('follows the time the classes took last time, not their number', () => {
    expect(shareDone({ classes, running: new Map(), done: new Set(['Quick']) }, 0)).toBeCloseTo(0.1);
    expect(shareDone({ classes, running: new Map([['Slow', 0]]), done: new Set(['Quick']) }, 450)).toBeCloseTo(0.55);
  });

  it('is never whole while a class runs longer than last time', () => {
    expect(shareDone({ classes, running: new Map([['Slow', 0]]), done: new Set(['Quick']) }, 60_000)).toBeLessThan(1);
  });

  it('counts classes in a project never run', () => {
    const fresh = classes.map(({ target }) => ({ target }));
    expect(shareDone({ classes: fresh, running: new Map([['Slow', 0]]), done: new Set(['Quick']) }, 60_000)).toBeCloseTo(0.5);
  });
});

it('draws a bar as wide as asked, readable without colour', () => {
  expect(stripVTControlCharacters(barOf(0.5, 10))).toBe('━━━━━─────');
});
