// A configurationEditor names a Lightning web component that the project or one of its packages holds (#320).

import { describe, expect, it } from 'vitest';
import { checkProject } from '@napex/project/check';
import { flagsOf, outcomes, projectFolder } from '../../test/project-folder.ts';

const AT = 'force-app/main/default';

const bundle = (name: string, at = `${AT}/lwc`) => ({
  [`${at}/${name}/${name}.js`]: 'export {};',
  [`${at}/${name}/${name}.js-meta.xml`]: '<LightningComponentBundle xmlns="http://soap.sforce.com/2006/04/metadata"/>',
});

const COMPONENTS = { ...bundle('myEditor'), [`${AT}/aura/myAura/myAura.cmp`]: '<aura:component/>', [`${AT}/aura/myAura/myAura.cmp-meta.xml`]: '<AuraDefinitionBundle/>' };

const OWN = { 'sfdx-project.json': JSON.stringify({ packageDirectories: [{ path: 'force-app' }], namespace: 'own', sourceApiVersion: '68.0' }) };
const PACKAGE = { 'acme.json': JSON.stringify({ namespace: 'Acme', classes: [] }) };

const actionWith = (editor: string) => `public class Action { @InvocableMethod(configurationEditor='${editor}') public static void go() {} }`;

const projectWith = (editor: string, files: Record<string, string> = {}) =>
  projectFolder({
    ...COMPONENTS,
    ...files,
    [`${AT}/classes/Action.cls`]: actionWith(editor),
    [`${AT}/classes/ActionTest.cls`]: '@IsTest private class ActionTest { @IsTest static void t() { Action.go(); } }',
  });

async function outcome(editor: string, files?: Record<string, string>, ...argv: string[]) {
  const folder = projectWith(editor, files);
  const flags = flagsOf(folder, ...argv);
  const { problems } = await checkProject({ folder, flags });
  return { run: await outcomes(folder, 'ActionTest', { flags }), check: problems.map((p) => p.message) };
}

const RUNS = { run: ['Pass'], check: [] };

describe('a configurationEditor', () => {
  it.each(['c:myEditor', 'c-my-editor'])('compiles with %s, a component of the project', async (editor) => {
    expect(await outcome(editor)).toEqual(RUNS);
  });

  it.each(['c:nope', 'c-nope', 'c:myAura'])('is refused with %s, which the project does not hold', async (editor) => {
    const refusal = `Invalid value for property configurationEditor: ${editor} is not a valid Lightning Web Component name`;
    const { run, check } = await outcome(editor);
    expect(run).toEqual([expect.stringContaining(refusal)]);
    expect(check).toEqual([refusal]);
  });

  it.each(['c:myEditor', 'own:myEditor'])('compiles with %s in a project of the namespace own', async (editor) => {
    expect(await outcome(editor, OWN)).toEqual(RUNS);
  });

  it('takes any component of a package, whose signatures do not list them', async () => {
    expect(await outcome('acme:theirEditor', PACKAGE, '--package', 'acme.json')).toEqual(RUNS);
  });

  it.each(['acme-their-editor', 'acme:theirEditor'])('takes %s, of a package the project does not declare', async (editor) => {
    expect(await outcome(editor)).toEqual(RUNS);
  });

  it('takes a component of a package by its namespace, and by c inside the source of that package', async () => {
    const source = { 'pkg/classes/Theirs.cls': actionWith('c:theirEditor').replace('Action', 'Theirs'), ...bundle('theirEditor', 'pkg/lwc') };
    expect(await outcome('lib:theirEditor', source, '--source', 'lib=pkg')).toEqual(RUNS);
  });

  it('is a Gap with a component of lightning, on which an org fails, and check reports the other errors too', async () => {
    const broken = { [`${AT}/classes/Broken.cls`]: "public class Broken { Integer i = 'a'; }" };
    const { run, check } = await outcome('lightning-input', broken);
    expect(run).toEqual([expect.stringContaining('not implemented: a configurationEditor of the namespace lightning')]);
    expect(check).toEqual(expect.arrayContaining([expect.stringContaining('not implemented: a configurationEditor of the namespace lightning'), 'Illegal assignment from String to Integer']));
    expect(check).toHaveLength(2);
  });
});
