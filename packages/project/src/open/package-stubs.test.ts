import { describe, expect, it } from 'vitest';
import type { PackageSignatures } from '@napex/apex-classes';
import { flagsOf, outcomes, projectFolder } from '../../test/project-folder.ts';

const SIGS: PackageSignatures = { namespace: 'Acme', classes: [{ name: 'Svc', constructors: [], methods: [{ name: 'greet', static: true, params: [], returns: 'String' }], properties: [], inner: [] }] };

describe('--package and --fakes', () => {
  const CLASSES = 'force-app/main/default/classes';
  const TEST = `@IsTest class PkgTest { @IsTest static void t() { System.assertEquals(null, Acme.Svc.greet()); } }`;

  const answered = async (files: Record<string, string>, fakes?: string) => {
    const dir = projectFolder({ 'acme.json': JSON.stringify(SIGS), ...files });
    return outcomes(dir, 'PkgTest', { flags: flagsOf(dir, '--package', 'acme.json', ...(fakes ? ['--fakes', fakes] : [])) });
  };

  it('a package method returns null from the stub', async () => {
    expect(await answered({ [`${CLASSES}/PkgTest.cls`]: TEST })).toEqual(['Pass']);
  });

  it('a fake overrides a stub method', async () => {
    const fake = "global class Svc { global static String greet() { return 'hi'; } }";
    expect(await answered({ 'fakes/Acme/Svc.cls': fake, [`${CLASSES}/PkgTest.cls`]: TEST.replace('null,', "'hi',") }, 'fakes')).toEqual(['Pass']);
  });
});
