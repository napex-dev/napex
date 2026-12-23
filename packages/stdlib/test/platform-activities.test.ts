import { NotImplementedError } from '@napex/plugin-api';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { nativeContext } from '../../plugin-api/test/org-kit.ts';
import { STANDARD, planFor } from '../src/order-of-execution/index.ts';
import { activities } from '../src/platform/activities.ts';
import { PLATFORM } from '../src/platform/index.ts';

// The Task and Event family of the platform layer: its plans per verb, and the cases its table names.

const ctx = nativeContext();
const CASES = new URL('../../conformance/cases/', import.meta.url);

describe('Task and Event plans', () => {
  it('the family is listed in the platform layer', () => {
    expect(PLATFORM).toContain(activities);
  });

  it('insert and update run a plan of their own, delete and undelete the standard plan', () => {
    for (const object of ['Task', 'Event']) {
      for (const kind of ['insert', 'update'] as const) expect(planFor(ctx, object, kind)).not.toBe(STANDARD);
      for (const kind of ['delete', 'undelete'] as const) expect(planFor(ctx, object, kind)).toBe(STANDARD);
    }
  });

  it('an upsert-free verb the family has no plan for would be a Gap: every kind is declared', () => {
    for (const { object, plans } of activities.objects) {
      for (const kind of ['insert', 'update', 'delete', 'undelete'] as const) expect(plans[kind], `${object} ${kind}`).toBeDefined();
    }
    expect(() => planFor(ctx, 'Task', 'insert', [{ family: 'x', objects: [{ object: 'Task', plans: {} }] }])).toThrow(NotImplementedError);
  });

  it('every case the file names exists', () => {
    const source = readFileSync(new URL('../src/platform/activities.ts', import.meta.url), 'utf8');
    const table = source.split('\n').filter((l) => l.startsWith('// |'));
    const named = new Set([...table.join('\n').matchAll(/\b(dml)\/(\d+)/g)].map((m) => `${m[1]}/${m[2]}`));
    expect(named.size).toBeGreaterThan(0);
    for (const id of named) {
      const [area, number] = id.split('/');
      const found = readdirSync(new URL(`${area}/`, CASES)).some((f) => f.startsWith(`${number}-`) && f.endsWith('.expected.json'));
      expect(found, id).toBe(true);
    }
    expect(existsSync(CASES)).toBe(true);
  });
});
