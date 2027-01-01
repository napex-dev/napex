// The hook that keeps an agent from paging through output Claude Code cut: which calls it refuses, and what it says.
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { expect, test } from 'vitest';

const HOOK = join(import.meta.dirname, '../../../../.claude/hooks/refuse-paging.mjs');
const SAVED = '/home/me/.claude/projects/napex/1234/tool-results/babc.txt';

const ask = (tool_name: string, tool_input: object) =>
  spawnSync(process.execPath, [HOOK], { input: JSON.stringify({ tool_name, tool_input }), encoding: 'utf8' });
const shell = (command: string) => ask('Bash', { command }).status;

test.each([
  `cat ${SAVED}`,
  `tail -c +2000 ${SAVED} | head -c 29500`,
  `F=${SAVED}; tail -c +26000 $F; git grep -n word -- packages`,
  `F=/home/me/.claude/projects/napex/1234/tool-results; head -c 29000 $F/babc.txt`,
  `sed -n 1,600p ${SAVED}`,
  'cd /home/me/.claude/projects/napex/1234/tool-results/; head -c 25000 babc.txt',
])('refuses %s', (command) => {
  expect(shell(command)).toBe(2);
});

test.each([
  `grep -n FAIL ${SAVED}`,
  `cat ${SAVED} | grep FAIL`,
  `tail -40 ${SAVED}`,
  `sed -n 200,260p ${SAVED}`,
  'cat packages/cli/src/main.ts',
])('allows %s', (command) => {
  expect(shell(command)).toBe(0);
});

test('a Read of the saved file needs a short range', () => {
  expect(ask('Read', { file_path: SAVED }).status).toBe(2);
  expect(ask('Read', { file_path: SAVED, offset: 300, limit: 80 }).status).toBe(0);
  expect(ask('Read', { file_path: '/repo/packages/cli/src/main.ts' }).status).toBe(0);
});

test('the refusal says what to do instead', () => {
  expect(ask('Read', { file_path: SAVED }).stderr).toContain('run a narrower command');
});
