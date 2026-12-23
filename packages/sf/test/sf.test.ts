// How Napex starts the Salesforce CLI, on every system: on Windows `sf` is a batch file, which Node does not start by itself.

import { chmodSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { runSf, sfReason } from '@napex/sf';

/** An environment in which `sf` is a stand-in: it prints the arguments it was given, or ends with the code after `--exit`. */
function withFakeSf(): NodeJS.ProcessEnv {
  const dir = mkdtempSync(join(tmpdir(), 'napex-fake sf-'));
  writeFileSync(join(dir, 'fake.cjs'), "const a = process.argv.slice(2); console.log(JSON.stringify(a)); if (a[0] === '--exit') process.exit(Number(a[1]));\n");
  if (process.platform === 'win32') writeFileSync(join(dir, 'sf.cmd'), `@echo off\r\n"${process.execPath}" "%~dp0fake.cjs" %*\r\n`);
  else {
    writeFileSync(join(dir, 'sf'), `#!/bin/sh\nexec "${process.execPath}" "$(dirname "$0")/fake.cjs" "$@"\n`);
    chmodSync(join(dir, 'sf'), 0o755);
  }
  const path = Object.keys(process.env).find((k) => k.toUpperCase() === 'PATH')!;
  return { ...process.env, [path]: `${dir}${delimiter}${process.env[path]}` };
}

describe('runSf', () => {
  it('gives sf each argument as it is', async () => {
    const args = ['data', 'query', '--query', "SELECT Name FROM ApexClass WHERE NamespacePrefix = 'a b' AND (Status = 'Active' OR Name < 'x & y | 100%')", '--json'];
    expect(JSON.parse((await runSf(args, { env: withFakeSf() })).stdout)).toEqual(args);
  });

  it('fails with the exit code and what sf printed', async () => {
    await expect(runSf(['--exit', '3'], { env: withFakeSf() })).rejects.toMatchObject({ code: 3, stdout: '["--exit","3"]\n' });
  });

  it("reads the reason from what a failed command printed, sf's own or the API's", () => {
    expect(sfReason({ stdout: '{"status":1,"message":"No default org"}' })).toBe('No default org');
    expect(sfReason({ stdout: '[{"errorCode":"INVALID_FIELD","message":"No such column"}]' })).toBe('No such column');
    expect(sfReason({ stdout: 'not JSON' })).toBeUndefined();
    expect(sfReason(new Error('spawn failed'))).toBeUndefined();
  });

  it('says ENOENT when sf is not installed', async () => {
    const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => k.toUpperCase() !== 'PATH'));
    await expect(runSf(['org', 'display'], { env: { ...env, PATH: mkdtempSync(join(tmpdir(), 'napex-no-sf-')) } })).rejects.toMatchObject({ code: 'ENOENT' });
  });
});
