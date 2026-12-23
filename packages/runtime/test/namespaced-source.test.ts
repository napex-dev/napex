// A library's metadata beside the project's of the same name: the calling code's own namespace first, then the project's (cases metadata/014, 015).

import { describe, expect, it } from 'vitest';
import type { CustomMetadataRecord, FeatureParameter, SObjectDescribe } from '@napex/plugin-api';
import { orgRuntime } from './org-runtime.ts';

const type: SObjectDescribe = { name: 'lib__Setting__mdt', fields: [{ name: 'Id', type: 'id' }, { name: 'DeveloperName', type: 'string' }, { name: 'NamespacePrefix', type: 'string' }] };
const record = (DeveloperName: string, NamespacePrefix: string | null, n: number): CustomMetadataRecord => ({ Id: `m00000000000000${n}AA`, DeveloperName, NamespacePrefix });
/** The library's records come first: the order must not decide. */
const records = [record('All', 'lib', 1), record('All', null, 2), record('Only', 'lib', 3)];
const twoPackages = [record('Two', 'lib', 4), record('Two', 'other', 5)];

function run(script: string, featureParameters?: ReadonlyMap<string, FeatureParameter>, rows = records) {
  const runtime = orgRuntime({ objects: [type], org: { customMetadata: () => rows }, featureParameters });
  runtime.loadClass(
    `global class Own {
       global static String all() { return lib__Setting__mdt.getInstance('All').NamespacePrefix + '/' + lib__Setting__mdt.getAll().get('All').NamespacePrefix; }
       global static Boolean flag() { return FeatureManagement.checkPackageBooleanValue('Flag'); }
     }`,
    'Own.cls',
    'lib',
  );
  return runtime.runAnonymous(script);
}

const debug = (script: string, featureParameters?: ReadonlyMap<string, FeatureParameter>) => {
  const r = run(script, featureParameters);
  expect(r.compileProblem ?? r.notImplemented ?? r.exception).toBeNull();
  return r.debug.map((d) => d.message);
};

describe('custom metadata records of one DeveloperName in two namespaces', () => {
  const mine = `lib__Setting__mdt.getInstance('All').NamespacePrefix + '/' + lib__Setting__mdt.getAll().get('All').NamespacePrefix`;

  it("reads the project's by the bare name, in getInstance and getAll alike", () => {
    expect(debug(`System.debug(${mine});`)).toEqual(['null/null']);
  });

  it("reads a library's own by the bare name in its code", () => {
    expect(debug(`System.debug(lib.Own.all());`)).toEqual(['lib/lib']);
  });

  it("reads the one library's where no one else has the name", () => {
    expect(debug(`System.debug(lib__Setting__mdt.getInstance('Only').NamespacePrefix);`)).toEqual(['lib']);
  });

  it('raises a Gap where only several libraries have the name', () => {
    expect(run(`System.debug(lib__Setting__mdt.getInstance('Two'));`, undefined, twoPackages).notImplemented).toContain('two packages');
    expect(run(`System.debug(lib__Setting__mdt.getAll().size());`, undefined, twoPackages).notImplemented).toContain('two packages');
  });
});

describe('feature parameters of one name in the project and a library', () => {
  const parameters = new Map<string, FeatureParameter>([
    ['lib.flag', { name: 'Flag', type: 'Boolean', value: 'true' }],
    ['flag', { name: 'Flag', type: 'Boolean', value: 'false' }],
  ]);

  it('reads each in its own code', () => {
    expect(debug(`System.debug(FeatureManagement.checkPackageBooleanValue('Flag')); System.debug(lib.Own.flag());`, parameters)).toEqual(['false', 'true']);
  });

  it("sets the one it reads, not the other", () => {
    expect(debug(`FeatureManagement.setPackageBooleanValue('Flag', true); System.debug(FeatureManagement.checkPackageBooleanValue('Flag')); FeatureManagement.setPackageBooleanValue('Flag', false); System.debug(lib.Own.flag());`, parameters)).toEqual(['true', 'true']);
  });
});
