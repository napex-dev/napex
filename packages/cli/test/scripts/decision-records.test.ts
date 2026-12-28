// The private check that refuses a decision record admitting a guess without a Gap.

import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { folderWith, runScript } from '../repo-script';

const RECORD = 'docs/agents/adr/0100-a.md';

function check(record: string) {
  return runScript('check-decisions.mjs', '--root', folderWith({ [RECORD]: record }));
}

describe('a decision record', () => {
  it.each([
    ['admits no guess', '- A sum is rounded half up.'],
    ['names the Gap raised', '- The order is not recorded, so it raises the Gap `record type order`.'],
    ['names it the other way round', '- A negative part is unrecorded: a `negative date part` Gap.'],
    ['only names code that holds such a word', '- `UNRECORDED` is what `assumed()` returns.'],
    ['speaks of the values a census goes on with', '- A census goes on with assumed values.'],
    ['speaks of one such value', '- The assumed value of a census made a loop endless.'],
  ])('passes when it %s', (_, record) => {
    const r = check(record);
    expect(r.stderr).toBe('');
    expect(r.status).toBe(0);
  });

  it.each(['not recorded', 'unrecorded', 'made-up', 'made up', 'guessed', 'a guess', 'assumed', 'an assumption', 'judgment', 'unverified', 'not verified', 'no recording'])('is refused when it says "%s" alone', (words) => {
    const r = check(`# Title\n\n## Decision\n\nThe number is ${words} here.\n`);
    expect(r.stderr).toContain(`${RECORD}:5`);
    expect(r.stderr).toContain('name the Gap it raises (Gap `feature`)');
    expect(r.status).toBe(1);
  });

  it('is refused for a value assumed outside a census', () => {
    expect(check('- The number is an assumed value here.').status).toBe(1);
  });

  it('is judged one list item at a time', () => {
    const r = check('- It raises the Gap `order`.\n- The number is\n  not recorded.\n');
    expect(r.stderr).toContain(`${RECORD}:2`);
    expect(r.status).toBe(1);
  });

  it('is refused when it says only that there is a gap', () => {
    expect(check('The message is not recorded: a Gap.').status).toBe(1);
  });

  it('fails, and does not pass, where the folder of records is missing', () => {
    const r = runScript('check-decisions.mjs', '--root', folderWith({ 'README.md': '' }));
    expect(r.status).toBe(1);
    expect(r.stderr).toContain(join('docs', 'agents', 'adr'));
  });
});
