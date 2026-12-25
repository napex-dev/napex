// The repository check of which part may import which, and by what way.

import { describe, expect, it } from 'vitest';
import { folderWith, runScript } from '../repo-script.ts';

const manifest = (name: string, ...needs: string[]) => ({ [`packages/${name}/package.json`]: JSON.stringify({ name: `@napex/${name}`, exports: './src/index.ts', dependencies: Object.fromEntries(needs.map((n) => [`@napex/${n}`, '*'])) }) });
const manifests = (...names: string[]) => Object.assign({}, ...names.map((name) => manifest(name, ...names.filter((n) => n !== name)))) as Record<string, string>;

const table = (layers: string[][]) => ({ 'scripts/import-order.json': JSON.stringify({ layers }) });

const twoPackages = {
  ...manifests('top', 'low'),
  ...table([['top'], ['low']]),
  'packages/top/src/index.ts': `import { a } from '@napex/low';`,
  'packages/low/src/index.ts': `export const a = 1;`,
};

const check = (files: Record<string, string>) => runScript('check-structure.mjs', '--root', folderWith(files));
const passes = (files: Record<string, string>) => {
  const r = check(files);
  expect(r.stderr).toBe('');
  expect(r.status).toBe(0);
};
const refuses = (files: Record<string, string>, ...says: string[]) => {
  const r = check(files);
  for (const text of says) expect(r.stderr).toContain(text);
  expect(r.status).toBe(1);
};

describe('the direction of imports', () => {
  it('lets a part import one below it', () => passes(twoPackages));

  it.each([
    ['an import', `import { b } from '@napex/top';`],
    ['a type import', `import type { B } from '@napex/top';`],
    ['a re-export', `export * from '@napex/top';`],
    ['an import inside a type', `export type B = import('@napex/top').B;`],
    ['a dynamic import', `export const b = () => import('@napex/top');`],
  ])('refuses %s of a part above, and says what to do', (_, source) => {
    refuses({ ...twoPackages, 'packages/low/src/b.ts': source }, 'packages/low/src/b.ts imports packages/top/src/index.ts', 'low may not import top', 'declare a port');
  });

  it('refuses an import of a part beside it', () => {
    refuses({ ...twoPackages, ...table([['top', 'low']]) }, 'top may not import low');
  });

  it('leaves the tests of a package free to import what is above it', () => {
    passes({ ...twoPackages, 'packages/low/test/a.test.ts': `import '@napex/top';` });
  });

  it('refuses source that imports a package its manifest does not name, and lets a test', () => {
    refuses({ ...twoPackages, ...manifest('top') }, 'packages/top/src/index.ts imports @napex/low, which packages/top/package.json does not list');
    passes({ ...twoPackages, ...manifest('low'), 'packages/low/test/a.test.ts': `import '@napex/top';` });
  });

  it('refuses a package the table does not have', () => {
    refuses({ ...twoPackages, ...manifests('new'), 'packages/new/src/index.ts': '' }, 'packages/new is not in scripts/import-order.json');
  });
});

describe('the folders of a package', () => {
  const parts = {
    ...manifests('lib'),
    ...table([['lib/top'], ['lib/low']]),
    'packages/lib/src/top/index.ts': `export * from '../low/index.ts';`,
    'packages/lib/src/low/index.ts': `export * from './store.ts';`,
    'packages/lib/src/low/store.ts': `export const a = 1;`,
  };

  it('are parts in the order of the table', () => {
    passes(parts);
    refuses({ ...parts, 'packages/lib/src/low/up.ts': `import '../top/index.ts';` }, 'lib/low may not import lib/top');
  });

  it('are imported through their index alone', () => {
    refuses({ ...parts, 'packages/lib/src/top/deep.ts': `import '../low/store.ts';` }, 'packages/lib/src/top/deep.ts imports packages/lib/src/low/store.ts', 'through packages/lib/src/low/index.ts');
  });

  it('leave a file outside them to the highest', () => {
    refuses({ ...parts, 'packages/lib/src/index.ts': '', 'packages/lib/src/low/up.ts': `import '../index.ts';` }, 'lib/low may not import lib/top');
  });
});

describe('the entry of a package', () => {
  const tests = { ...twoPackages, 'packages/low/test/kit.ts': '', 'packages/low/src/other.ts': '' };

  it.each([
    ['a path into another package', `import '../../low/src/other.ts';`],
    ['a name with a path', `import '@napex/low/src/other.ts';`],
    ['the tests of another package', `import '../../low/test/kit.ts';`],
  ])('refuses %s', (_, source) => {
    refuses({ ...tests, 'packages/top/src/a.ts': source }, 'around the entry', 'packages/low/src/index.ts');
    refuses({ ...tests, 'packages/top/test/a.test.ts': source }, 'around the entry');
  });

  it('lets in each path a package exports', () => {
    const exported = { 'packages/low/package.json': JSON.stringify({ name: '@napex/low', exports: { './other': './src/other.ts' } }) };
    passes({ ...tests, ...exported, 'packages/top/src/index.ts': '', 'packages/top/src/a.ts': `import '@napex/low/other';` });
  });

  it('leaves the tests of a package its own files', () => {
    passes({ ...tests, 'packages/low/test/a.test.ts': `import '../src/other.ts'; import './kit.ts';` });
  });
});

describe('a cycle of imports', () => {
  const cycle = {
    ...twoPackages,
    'packages/low/src/a.ts': `import type { B } from './b.ts';`,
    'packages/low/src/b.ts': `import './c';`,
    'packages/low/src/c.ts': `import './a.ts';`,
  };

  it('is refused, with the way round', () => {
    refuses(cycle, 'packages/low/src/a.ts imports packages/low/src/b.ts, which imports it back', 'b.ts > packages/low/src/c.ts > packages/low/src/a.ts');
  });

  it('is let be inside one recursive walk of a tree', () => {
    passes({ ...manifests('runtime'), ...table([['runtime']]), 'packages/apex/interpreter/src/compile/a.ts': `import './b.ts';`, 'packages/apex/interpreter/src/compile/b.ts': `import './a.ts';` });
  });
});

describe('names', () => {
  it('refuses two files of one name in a package, index apart', () => {
    passes({ ...twoPackages, 'packages/low/src/sub/index.ts': '', 'packages/top/src/a.ts': '', 'packages/low/src/a.ts': '' });
    refuses({ ...twoPackages, 'packages/low/src/a.ts': '', 'packages/low/src/sub/a.ts': '' }, 'packages/low/src/sub/a.ts', 'two files named a.ts');
  });

  it.each(['utils', 'helpers', 'common', 'shared', 'core', 'platform'])('refuses a folder named %s', (name) => {
    refuses({ ...twoPackages, [`packages/low/src/${name}/a.ts`]: '' }, `packages/low/src/${name}`, 'name it for what');
  });

  it('leaves the folders of conformance data and vendored code alone', () => {
    passes({ ...twoPackages, 'packages/low/cases/core/a.js': '', 'packages/lightning/preview/src/recipes/utils/a.js': '' });
  });
});
