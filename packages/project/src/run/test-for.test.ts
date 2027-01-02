// A test class that names its subject only in testFor runs, and a name the project does not hold is refused (#347).

import { describe, expect, it } from 'vitest';
import { checkProject } from '@napex/project/check';
import { runTests } from '@napex/project/testing';
import { flagsOf, outcomes, projectFolder } from '../../test/project-folder.ts';

const AT = 'force-app/main/default';

const SUBJECTS = {
  [`${AT}/classes/Thing.cls`]: 'public class Thing { public class Part {} }',
  [`${AT}/triggers/ThingT.trigger`]: 'trigger ThingT on Account (before insert) {}',
};

const OWN = { 'sfdx-project.json': JSON.stringify({ packageDirectories: [{ path: 'force-app' }], namespace: 'own', sourceApiVersion: '68.0' }) };

const SVC = { name: 'Svc', constructors: [], methods: [], properties: [] };
const PACKAGE = { 'acme.json': JSON.stringify({ namespace: 'Acme', classes: [{ ...SVC, inner: [{ ...SVC, name: 'Part', inner: [] }] }] }) };

async function outcome(targets: string, files: Record<string, string> = {}, ...argv: string[]) {
  const folder = projectFolder({ ...SUBJECTS, ...files, [`${AT}/classes/ThingTest.cls`]: `@IsTest(testFor='${targets}') private class ThingTest { @IsTest static void t() {} }` });
  const flags = flagsOf(folder, ...argv);
  const { problems } = await checkProject({ folder, flags });
  return { run: await outcomes(folder, 'ThingTest', { flags }), check: problems.map((p) => p.message) };
}

const RUNS = { run: ['Pass'], check: [] };

const refusal = (missing: string) => `Invalid value for property testFor expected Apex ${missing} not found`;

describe('a test class that names its subject only in testFor', () => {
  it.each(['ApexClass:Thing', 'apexclass:thing', 'ApexClass:Thing.Part', 'ApexTrigger:ThingT', 'ApexTrigger:thingt', 'ApexClass:Thing, ApexTrigger:ThingT'])('runs with %s', async (targets) => {
    expect(await outcome(targets)).toEqual(RUNS);
  });

  it.each(['ApexClass:Thing', 'ApexClass:own.Thing', 'ApexClass:own.Thing.Part', 'ApexTrigger:ThingT', 'ApexTrigger:own.ThingT'])('runs with %s in a project of the namespace own', async (targets) => {
    expect(await outcome(targets, OWN)).toEqual(RUNS);
  });

  it.each([
    ['ApexClass:Thingy', 'class Thingy'],
    ['ApexTrigger:Thing', 'trigger Thing'],
    ['ApexClass:Thing.Nope', 'class Thing.Nope'],
    ['ApexClass:c.Thing', 'class c.Thing'],
    ['ApexClass:.Thing', 'class .Thing'],
    ['ApexTrigger:c.ThingT', 'trigger c.ThingT'],
    ['ApexTrigger:a.b.c', 'trigger a.b.c'],
    ['ApexTrigger:System.ThingT', 'trigger System.ThingT'],
    ['ApexClass:System.String', 'class System.String'],
  ])('is refused with %s, which the project does not hold', async (targets, missing) => {
    const { run, check } = await outcome(targets);
    expect(run).toEqual([expect.stringContaining(refusal(missing))]);
    expect(check).toEqual([refusal(missing)]);
  });

  it.each(['ApexClass:Acme.Svc', 'ApexClass:Acme.Svc.Part', 'ApexTrigger:Acme.SvcT'])('runs with %s, of a package the project does not declare', async (targets) => {
    expect(await outcome(targets)).toEqual(RUNS);
  });

  it('refuses a name its own namespace or a library does not hold', async () => {
    expect((await outcome('ApexClass:own.Nope', OWN)).check).toEqual([refusal('class own.Nope')]);
    const library = { 'lib/classes/Theirs.cls': 'global class Theirs {}' };
    const flags = ['--source', 'lib=lib'];
    expect(await outcome('ApexClass:lib.Theirs', library, ...flags)).toEqual(RUNS);
    expect((await outcome('ApexClass:lib.Nope', library, ...flags)).check).toEqual([refusal('class lib.Nope')]);
    expect((await outcome('ApexTrigger:lib.Nope', library, ...flags)).check).toEqual([refusal('trigger lib.Nope')]);
  });

  it('finds a class of a package by its signatures, and takes a trigger of it, which they do not list', async () => {
    for (const targets of ['ApexClass:Acme.Svc', 'ApexClass:acme.svc.part', 'ApexTrigger:Acme.SvcT']) expect(await outcome(targets, PACKAGE, '--package', 'acme.json')).toEqual(RUNS);
    expect((await outcome('ApexClass:Acme.Nope', PACKAGE, '--package', 'acme.json')).check).toEqual([refusal('class Acme.Nope')]);
  });

  it('runs with --all', async () => {
    const folder = projectFolder({ ...SUBJECTS, [`${AT}/classes/ThingTest.cls`]: "@IsTest(testFor='ApexClass:Thing') private class ThingTest { @IsTest static void t() {} }" });
    const { classes } = await runTests({ folder, targets: [], all: true, jobs: 1 });
    expect(classes.flatMap((c) => c.methods.map((m) => m.outcome))).toEqual(['Pass']);
  });

  it('does not compile when the class does not, and runs beside a trigger that does not', async () => {
    const broken = { [`${AT}/classes/Thing.cls`]: "public class Thing { Integer i = 'a'; }", [`${AT}/triggers/ThingT.trigger`]: "trigger ThingT on Account (before insert) { Integer i = 'a'; }" };
    expect((await outcome('ApexClass:Thing', broken)).run).toEqual([expect.stringContaining('Illegal assignment from String to Integer')]);
    expect((await outcome('ApexTrigger:ThingT', broken)).run).toEqual(['Pass']);
  });
});
