import { describe, expect, it } from 'vitest';
import { checkCase, checkCases, listCases, type Outcome } from '@napex/conformance';
import { chunksOf } from './check-cases.ts';

const untimed = (outcomes: Outcome[]) => outcomes.map(({ ms: _, ...rest }) => rest);

describe('checkCases', () => {
  it('gives in threads the outcomes of a check without them, in the order of the cases', async () => {
    const cases = listCases('strings/0').concat(listCases('regex/0'));
    expect(untimed(await checkCases(cases, 2))).toEqual(untimed(cases.map(checkCase)));
  });

  it('keeps the cases of a chunk in one folder', () => {
    const cases = [...listCases('strings/0'), ...listCases('regex/0')];
    const chunks = chunksOf(cases, 5);
    expect(chunks.flat()).toEqual(cases);
    for (const chunk of chunks) expect(new Set(chunk.map((c) => c.id.split('/')[0])).size).toBe(1);
  });
});
