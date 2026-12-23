import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { openSession } from '../src/testrun.ts';

// A project of its own labels and one package's, as a package repo keeps them in the Metadata API layout.
const dir = mkdtempSync(join(tmpdir(), 'napex-ns-labels-'));
const put = (path: string, body: string) => {
  mkdirSync(join(dir, path, '..'), { recursive: true });
  writeFileSync(join(dir, path), body);
};
const labels = (...pairs: [string, string][]) => `<CustomLabels>${pairs.map(([n, v]) => `<labels><fullName>${n}</fullName><value>${v}</value></labels>`).join('')}</CustomLabels>`;

put('sfdx-project.json', JSON.stringify({ packageDirectories: [{ path: 'force-app', default: true }], sourceApiVersion: '68.0' }));
const flags = { sources: [{ path: join(dir, 'pkg/src'), namespace: 'npe03' }] };
put('force-app/labels/CustomLabels.labels-meta.xml', labels(['Own', 'mine']));
put('pkg/src/labels/CustomLabels.labels', labels(['StageName', 'Prospecting'], ['Own', 'theirs']));
put(
  'force-app/classes/NsLabelTest.cls',
  `@IsTest private class NsLabelTest {
  @IsTest static void readsAPackagesLabel() {
    System.assertEquals('Prospecting', System.Label.npe03.StageName);
    System.assertEquals('Prospecting', Label.NPE03.stagename);
    System.assertEquals(11, Label.npe03.StageName.length());
  }
  @IsTest static void keepsTheProjectsLabelApartFromThePackages() {
    System.assertEquals('mine', Label.Own);
    System.assertEquals('theirs', Label.npe03.Own);
    System.assertEquals(4, Label.Own.length());
  }
}`,
);
put('force-app/classes/UnknownNsLabelTest.cls', `@IsTest private class UnknownNsLabelTest { @IsTest static void a() { String s = Label.npe03.Missing; } }`);

describe('labels of a package', () => {
  it('reads Label.<namespace>.<name> from the package source, apart from the project labels', () => {
    const result = openSession({ folder: dir, flags }).run('NsLabelTest');
    expect(result.methods.map((m) => [m.name, m.outcome, m.message])).toEqual([
      ['keepsTheProjectsLabelApartFromThePackages', 'Pass', null],
      ['readsAPackagesLabel', 'Pass', null],
    ]);
  });

  it('refuses a label the package does not have', () => {
    const result = openSession({ folder: dir, flags }).run('UnknownNsLabelTest');
    expect(result.status).toBe('compile-error');
    expect(result.compileProblem).toMatch(/External string does not exist: npe03\.Missing/i);
  });
});
