// The changes made to published base modules as they are served still fit the installed package.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { baseDir } from '../src/packages.ts';
import { patched } from '../src/patches.ts';

const file = join(baseDir, 'src/lightning/internationalizationLibrary/datetime/dateTimeUtils.js');

describe('patched', () => {
  it('writes a date of a digits-only pattern by the pattern, as an org does', () => {
    const source = readFileSync(file, 'utf8');
    const got = patched(file, source);
    expect(got).not.toBe(source);
    const writtenDate = new Function(`return ${got.match(/\/\* napex \*\/([\s\S]*?)\/\* end \*\//)![1]}`)() as (pattern: string, date: Date) => string | undefined;
    const date = new Date(Date.UTC(2026, 0, 5));
    expect(writtenDate('dd-MM-yyyy', date)).toBe('05-01-2026');
    expect(writtenDate('d/M/yyyy', date)).toBe('5/1/2026');
    expect(writtenDate('MMM d, yyyy', date)).toBeUndefined();
  });

  it('leaves every other file as published', () => {
    expect(patched('/x/input.js', 'a')).toBe('a');
  });
});
