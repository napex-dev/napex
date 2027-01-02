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

  const method = (name: string, returns: string) => ({ name, static: true, params: [], returns });
  const ERASED: PackageSignatures = { namespace: 'Acme', classes: [{ name: 'Svc', constructors: [], methods: [method('byName', 'Map'), method('all', 'List')], properties: [], inner: [{ name: 'Item', constructors: [], methods: [], properties: [], inner: [] }] }] };
  const assigning = (statement: string, files: Record<string, string> = {}) =>
    answered({ 'acme.json': JSON.stringify(ERASED), [`${CLASSES}/PkgTest.cls`]: `@IsTest class PkgTest { @IsTest static void t() { ${statement} } }`, ...files }, Object.keys(files).length ? 'fakes' : undefined);

  it.each(['Map<String, Acme.Svc.Item> m = Acme.Svc.byName();', 'List<Acme.Svc.Item> m = Acme.Svc.all();'])('a signatures file that names a Map or List without its type arguments takes %s', async (statement) => {
    expect(await assigning(`${statement} System.assertEquals(null, m);`)).toEqual(['Pass']);
  });

  it('a typed Map of a fake goes where the signatures name a bare one', async () => {
    const fake = "global class Svc { global static Map<String, Acme.Svc.Item> byName() { return new Map<String, Acme.Svc.Item>{ 'a' => null }; } }";
    expect(await assigning('Map<String, Acme.Svc.Item> m = Acme.Svc.byName(); System.assertEquals(1, m.size());', { 'fakes/Acme/Svc.cls': fake })).toEqual(['Pass']);
  });
});
