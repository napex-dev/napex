import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { testTimesFile } from '../open/index.ts';
import { startPool } from './pool.ts';
import { workersWorthwhile } from './times.ts';

const NAMES = ['A_Test', 'B_Test', 'C_Test', 'D_Test'];

function projectOf(names: string[]): string {
  const dir = mkdtempSync(join(tmpdir(), 'napex-pool-'));
  mkdirSync(join(dir, 'src'));
  writeFileSync(join(dir, 'sfdx-project.json'), JSON.stringify({ packageDirectories: [{ path: 'src' }], sourceApiVersion: '68.0' }));
  for (const name of names) writeFileSync(join(dir, 'src', `${name}.cls`), `@IsTest class ${name} { @IsTest static void t() { System.assert(true); } }`);
  return dir;
}

function slotsOf(count: number) {
  let free = count;
  let most = 0;
  let held = 0;
  const take = () => {
    if (!free) return undefined;
    free--;
    most = Math.max(most, ++held);
    return () => {
      free++;
      held--;
    };
  };
  return { take, most: () => most, held: () => held, add: () => free++ };
}

describe('the workers of a run and the slots of the machine', () => {
  const passed = (results: { target: string; status: string }[]) => results.map((r) => `${r.target} ${r.status}`).sort();
  const all = NAMES.map((name) => `${name} pass`);

  it('takes no more slots than its size, and gives back every one', async () => {
    const slots = slotsOf(9);
    expect(passed(await startPool({ folder: projectOf(NAMES) }, 2, slots.take).run(NAMES, () => {}))).toEqual(all);
    expect([slots.most(), slots.held()]).toEqual([2, 0]);
  });

  it('runs every class on one worker when no slot is free', async () => {
    const slots = slotsOf(0);
    expect(passed(await startPool({ folder: projectOf(NAMES) }, 3, slots.take).run(NAMES, () => {}))).toEqual(all);
    expect(slots.most()).toBe(0);
  });

  it('starts one worker at the quick end, so results come early', async () => {
    const order: string[] = [];
    await startPool({ folder: projectOf(NAMES) }, 1, slotsOf(1).take).run(NAMES, () => {}, (target) => order.push(target));
    expect(order).toEqual([...NAMES].reverse());
  });

  it('takes a slot that comes free while classes wait', async () => {
    const slots = slotsOf(0);
    const pool = startPool({ folder: projectOf(NAMES) }, 2, slots.take);
    slots.add();
    expect(passed(await pool.run(NAMES, () => {}))).toEqual(all);
    expect([slots.most(), slots.held()]).toEqual([1, 0]);
  });
});

describe('how many workers a run is worth', () => {
  const timed = (times: Record<string, number>) => {
    const dir = projectOf([]);
    mkdirSync(dirname(testTimesFile(dir)), { recursive: true });
    writeFileSync(testTimesFile(dir), JSON.stringify(times));
    return dir;
  };

  it('is one for quick classes and more for slow ones, up to the most', () => {
    const dir = timed({ Quick: 300, Slow: 4000, Slowest: 90_000 });
    expect(workersWorthwhile(dir, ['Quick'], 6)).toBe(1);
    expect(workersWorthwhile(dir, ['Quick', 'Slow'], 6)).toBe(4);
    expect(workersWorthwhile(dir, 'all', 6)).toBe(6);
  });

  it('is the most for a class never timed and a project never run', () => {
    expect(workersWorthwhile(timed({ Quick: 300 }), ['Quick', 'New'], 6)).toBe(6);
    expect(workersWorthwhile(projectOf([]), 'all', 6)).toBe(6);
  });
});
