// What `npm run check:exports` refuses, with the repo's knip.json on a small workspace.

import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { cleanEnv, folderWith, repo } from '../repo-script.ts';

const manifest = (name: string, dependencies: Record<string, string> = {}) => JSON.stringify({ name: `@napex/${name}`, type: 'module', exports: './src/index.ts', dependencies });

const workspace = {
  'package.json': JSON.stringify({ name: 'w', private: true, type: 'module', workspaces: ['packages/*'] }),
  'knip.json': readFileSync(join(repo, 'knip.json'), 'utf8'),
  'packages/top/package.json': manifest('top', { '@napex/low': '*' }),
  'packages/top/src/index.ts': `import { used } from '@napex/low';\nused();`,
  'packages/low/package.json': manifest('low'),
  'packages/low/src/index.ts': `export const used = () => 1;`,
};

const check = (files: Record<string, string>) =>
  spawnSync(process.execPath, [join(repo, 'node_modules/knip/bin/knip.js'), '--no-progress', '--no-config-hints', '--directory', folderWith({ ...workspace, ...files })], { encoding: 'utf8', env: cleanEnv() });

describe('the check for unused exports', () => {
  it('lets an entry give what another part imports', () => {
    const r = check({});
    expect(r.stdout).toBe('');
    expect(r.status).toBe(0);
  });

  it('refuses an export of an entry that no part imports', () => {
    const r = check({ 'packages/low/src/index.ts': `export const used = () => 1;\nexport const unused = 2;` });
    expect(r.stdout).toContain('unused');
    expect(r.status).toBe(1);
  });
});
