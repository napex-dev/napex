// A library's field set beside the project's of the same name: two sets, looked up as custom metadata records are (cases metadata/014, 015).

import { describe, expect, it } from 'vitest';
import { layerFolders, memoryTree, mirrorFromSource } from '@napex/mirror';
import { orgRuntime } from './org-runtime.ts';

const xmlns = 'xmlns="http://soap.sforce.com/2006/04/metadata"';
const set = (label: string) => memoryTree({ 'objects/Account/fieldSets/Shown.fieldSet-meta.xml': `<FieldSet ${xmlns}><fullName>Shown</fullName><label>${label}</label></FieldSet>` });

/** The project's folder first: a library after it must not replace its set. */
const account = layerFolders([mirrorFromSource(set('Project')), mirrorFromSource(set('Library'), 'lib')]).objects.get('account')!;

function debug(script: string): string[] {
  const runtime = orgRuntime({ objects: [account] });
  runtime.loadClass(`global class Own { global static String shown() { return SObjectType.Account.fieldSets.Shown.getLabel() + '/' + SObjectType.Account.fieldSets.getMap().get('shown').getLabel(); } }`, 'Own.cls', 'lib');
  const r = runtime.runAnonymous(script);
  expect(r.compileProblem ?? r.notImplemented ?? r.exception).toBeNull();
  return r.debug.map((d) => d.message);
}

describe('field sets of one name in the project and a library', () => {
  it("reads the project's by the bare name and the library's by its namespace", () => {
    const get = (name: string) => `SObjectType.Account.fieldSets.getMap().get('${name}').getLabel()`;
    expect(debug(`System.debug(SObjectType.Account.fieldSets.Shown.getLabel()); System.debug(${get('shown')}); System.debug(${get('lib__shown')}); System.debug(SObjectType.Account.fieldSets.lib__Shown.getLabel());`)).toEqual(['Project', 'Project', 'Library', 'Library']);
  });

  it("reads the library's own by the bare name in its code", () => {
    expect(debug(`System.debug(lib.Own.shown());`)).toEqual(['Library/Library']);
  });
});
