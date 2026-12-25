import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { put } from '../../../test/cli-process.ts';
import { napex as run } from '../../../test/command-run.ts';

const saves = (name: string) => `@IsTest class ${name} { @IsTest static void saves() { insert new Account(Name = 'a'); } }`;

const dir = mkdtempSync(join(tmpdir(), 'napex-trace-'));
put(dir, 'sfdx-project.json', JSON.stringify({ packageDirectories: [{ path: 'force-app', default: true }], sourceApiVersion: '68.0' }));
put(dir, 'force-app/main/default/classes/FirstTest.cls', saves('FirstTest'));
put(dir, 'force-app/main/default/classes/SecondTest.cls', saves('SecondTest'));
put(dir, 'script.apex', `insert new Account();`);

const napex = async (args: string[]) => (await run(dir, args)).stdout;
const written = /TRACE Account insert write: row 0/g;

describe('--trace', () => {
  it('makes napex run say which phase refused which row, and why', async () => {
    expect(await napex(['run', 'script.apex', '--trace'])).toContain('TRACE Account insert customValidation: row 0 refused: REQUIRED_FIELD_MISSING: Required fields are missing: [Name]');
    expect(await napex(['run', 'script.apex'])).not.toContain('TRACE');
  });

  it('makes a run of several test classes print the steps of each method, and only then', async () => {
    expect((await napex(['test', 'FirstTest', 'SecondTest', '--trace'])).match(written)).toHaveLength(2);
    expect(await napex(['test', 'FirstTest', 'SecondTest'])).not.toContain('TRACE');
  });
});
