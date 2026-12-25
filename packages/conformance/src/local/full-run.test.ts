import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { withMachineLock } from '@napex/conformance';

const root = fileURLToPath(new URL('../../../..', import.meta.url));
const WAITING = 'waiting for another full run on this machine';

let home: string;
let release: () => void;
let held: Promise<void>;
beforeEach(async () => {
  home = mkdtempSync(join(tmpdir(), 'napex-home-'));
  await new Promise<void>((taken) => {
    held = withMachineLock('full-run', () => new Promise<void>((done) => ((release = done), taken())), { dir: join(home, '.cache', 'napex', 'locks') });
  });
});
afterEach(async () => {
  release();
  await held;
  rmSync(home, { recursive: true, force: true });
});

function start(args: string[]) {
  const child = spawn(process.execPath, args, { cwd: root, env: { ...process.env, HOME: home, USERPROFILE: home, FORCE_COLOR: '0' } });
  let output = '';
  const collect = (chunk: Buffer) => (output += chunk.toString());
  child.stdout.on('data', collect);
  child.stderr.on('data', collect);
  const ended = once(child, 'close').then(([code]) => ({ code: code as number | null, output }));
  const says = async (text: string) => {
    while (!output.includes(text) && child.exitCode === null) await Promise.race([once(child.stdout, 'data'), once(child.stderr, 'data'), ended]);
    return output;
  };
  return { child, ended, says };
}

const check = (...filter: string[]) => start(['--stack-size=4000', '--import', './packages/cli/src/preload.mjs', 'packages/cli/src/main.ts', 'conformance', 'check', ...filter]);

function testRun(...filter: string[]) {
  const config = join(home, 'vitest.config.mjs');
  writeFileSync(config, `export default { test: { globals: true, globalSetup: [${JSON.stringify(join(root, 'packages/conformance/src/local/full-test-run.ts'))}] } };\n`);
  writeFileSync(join(home, 'one.test.js'), "test('one', () => {});\n");
  return start(['node_modules/vitest/vitest.mjs', 'run', '--config', config, '--root', home, ...filter]);
}

describe('a full run while another holds the machine', () => {
  it('makes a full conformance check wait, and say for whom', async () => {
    const run = check();
    const said = await run.says(WAITING);
    expect(said).toContain(`${WAITING} (process ${process.pid} in ${process.cwd()})`);
    expect(said).not.toContain('pass');
    run.child.kill();
    await run.ended;
  });

  it('does not make a filtered conformance check wait', async () => {
    const { code, output } = await check('assert/001').ended;
    expect(output).not.toContain(WAITING);
    expect(code).toBe(0);
  });

  it('makes a full test run wait, and lets it go on after', async () => {
    const run = testRun();
    expect(await run.says(WAITING)).toContain(WAITING);
    release();
    const { code, output } = await run.ended;
    expect(output).toContain('1 passed');
    expect(code).toBe(0);
  });

  it.each([[['one']], [['-t', 'one']]])('does not make a test run filtered by %j wait', async (filter) => {
    const { code, output } = await testRun(...filter).ended;
    expect(output).not.toContain(WAITING);
    expect(code).toBe(0);
  });
});
