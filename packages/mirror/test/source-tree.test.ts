// One walk of a source folder (docs/explanation/design/project.md): the two adapters give the same tree.

import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative, sep } from 'node:path';
import { describe, expect, it } from 'vitest';
import { diskTree, memoryTree, type SourceKind, type SourceTree } from '@napex/mirror';

const FILES = {
  'main/classes/B.cls': 'public class B {}',
  'main/classes/A.cls': 'public class A {}',
  'main/classes/A.cls-meta.xml': '<ApexClass/>',
  'main/flows/One.flow': '<Flow/>',
  'main/customMetadata/Two.flow-meta.xml': '<Flow/>',
  'main/other/Three.flow': '<Flow/>',
  'main/objects/Thing__c/Thing__c.object-meta.xml': '<CustomObject/>',
  'main/objects/Thing__c/fields/F__c.field-meta.xml': '<CustomField/>',
  'main/objects/Old__c.object': '<CustomObject/>',
  'node_modules/pkg/classes/Dep.cls': 'public class Dep {}',
  '.sfdx/tools/Hidden.cls': 'public class Hidden {}',
};

const onDisk = (files: Record<string, string>): string => {
  const root = mkdtempSync(join(tmpdir(), 'napex-tree-'));
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), text);
  }
  return root;
};

/** The files below the tree's root, with `/` on every system. */
const paths = (tree: SourceTree, kind: SourceKind) => tree.files(kind).map((f) => relative(tree.root, f.path).split(sep).join('/'));

describe.each([
  ['disk', () => diskTree(onDisk(FILES))],
  ['memory', () => memoryTree(FILES)],
])('a source tree of the %s adapter', (_, tree) => {
  it('gives the files of a kind in path order, without node_modules and dot folders', () => {
    expect(paths(tree(), 'class')).toEqual(['main/classes/A.cls', 'main/classes/B.cls']);
  });

  it('knows a retrieved file by its folder, and a source file anywhere', () => {
    expect(tree().files('flow').map((f) => [f.name, f.folder])).toEqual([['Two', 'customMetadata'], ['One', 'flows']]);
  });

  it('reads a file and the one beside it when asked', () => {
    const [a, b] = tree().files('class');
    expect(a!.text()).toBe('public class A {}');
    expect(a!.sibling('A.cls-meta.xml')?.xml().name).toBe('ApexClass');
    expect(b!.sibling('B.cls-meta.xml')).toBeUndefined();
  });

  it('gives what the objects folders hold of each object', () => {
    const [old, thing] = tree().objects();
    expect([old!.name, old!.retrieved?.fileName]).toEqual(['Old__c', 'Old__c.object']);
    expect([thing!.name, thing!.meta?.fileName, thing!.fields.map((f) => f.name)]).toEqual(['Thing__c', 'Thing__c.object-meta.xml', ['F__c']]);
  });
});

describe('a source tree on disk', () => {
  it('follows a link to a folder and to a file, and is not stopped by a link to nothing', () => {
    const shared = onDisk({ 'classes/Linked.cls': 'public class Linked {}' });
    const root = onDisk({ 'classes/Own.cls': 'public class Own {}' });
    symlinkSync(join(shared, 'classes'), join(root, 'shared'));
    symlinkSync(join(shared, 'classes/Linked.cls'), join(root, 'classes/Alias.cls'));
    symlinkSync(join(shared, 'gone'), join(root, 'gone'));
    expect(paths(diskTree(root), 'class')).toEqual(['classes/Alias.cls', 'classes/Own.cls', 'shared/Linked.cls']);
  });

  // Two links to a parent used to double the walk at every level.
  it('does not enter a link to a folder it is in, and enters a link to a folder elsewhere', () => {
    const shared = onDisk({ 'classes/Linked.cls': 'public class Linked {}' });
    const root = onDisk({ 'main/classes/Own.cls': 'public class Own {}' });
    symlinkSync('..', join(root, 'main/loop'));
    symlinkSync('..', join(root, 'main/loop2'));
    symlinkSync(tmpdir(), join(root, 'main/above'));
    symlinkSync(shared, join(root, 'main/shared'));
    symlinkSync(join(root, 'main'), join(shared, 'back'));
    expect(paths(diskTree(root), 'class')).toEqual(['main/classes/Own.cls', 'main/shared/classes/Linked.cls']);
  });

  it('sees a change of a file in its stamp, and a new file in a new tree', () => {
    const root = onDisk({ 'classes/A.cls': 'public class A {}' });
    const tree = diskTree(root);
    const [a] = tree.files('class');
    const before = a!.stamp();
    writeFileSync(a!.path, 'public class A { Integer i; }');
    writeFileSync(join(root, 'classes/B.cls'), 'public class B {}');
    expect(a!.stamp()).not.toBe(before);
    expect(paths(tree, 'class')).toEqual(['classes/A.cls']);
    expect(paths(diskTree(root), 'class')).toEqual(['classes/A.cls', 'classes/B.cls']);
  });

  it('of a folder that is not there has no files', () => {
    const root = onDisk({});
    rmSync(root, { recursive: true });
    expect([diskTree(root).exists, diskTree(root).files('class')]).toEqual([false, []]);
  });
});
