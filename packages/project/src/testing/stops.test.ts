import { describe, expect, it } from 'vitest';
import { projectFolder, testRun } from '../../test/project-folder.ts';

const CLASSES = 'force-app/main/default/classes';
const cls = (name: string, body: string) => ({ [`${CLASSES}/${name}.cls`]: `@IsTest class ${name} { @IsTest static void t() { ${body} } }` });
const summaryOf = async (files: Record<string, string>, targets: string[]) => (await testRun(projectFolder(files), targets[0]!, { targets })).summary;

describe('whose a stop is', () => {
  it.each([
    ['an object of the project', "Schema.describeSObjects(new List<String>{ 'Contact' })[0].fields.getMap(); Id i = 'a0Z000000000000AAA'; i.getSObjectType();", 'setup'],
    ['an Id of a standard object', "Id i = '02c5B0000000002QAA'; i.getSObjectType();", 'gap'],
    ['a class member', 'Object o = Crypto.nope();', 'gap'],
  ])('is told by the Gap, for %s', async (_, body, by) => {
    const { classes } = await testRun(projectFolder(cls('StopTest', body)), 'StopTest');
    expect(classes[0]!.methods).toEqual([expect.objectContaining({ stoppedBy: by })]);
  });
});

describe('setup problems of a run', () => {
  it('are one for all packages the code names and the project does not load', async () => {
    const files = { ...cls('BillingTest', 'bill__Invoice__c i = new bill__Invoice__c();'), ...cls('ShippingTest', 'ship__Parcel__c p = new ship__Parcel__c();') };
    const { setup } = await summaryOf(files, ['BillingTest', 'ShippingTest']);
    expect(setup).toEqual([{ problem: expect.stringContaining('packages bill, ship are not loaded'), fix: expect.stringContaining('--source bill='), classes: 2, methods: 0, stops: ['BillingTest', 'ShippingTest'] }]);
  });

  it('leave out a compile error of the code itself', async () => {
    const { setup, gaps, compileErrors } = await summaryOf(cls('TypoTest', 'Integer n = nope;'), ['TypoTest']);
    expect({ setup, compileErrors, kinds: gaps.map((g) => g.kind) }).toEqual({ setup: [], compileErrors: 1, kinds: ['compile-error'] });
  });

  it('do not name a package that only a comment or a text names', async () => {
    const { setup } = await summaryOf(cls('BillingTest', "/* old__Thing__c */ String s = 'text__Thing__c'; bill__Invoice__c i;"), ['BillingTest']);
    expect(setup.map((s) => s.problem)).toEqual([expect.stringContaining('the package bill is not loaded')]);
  });

  it('count apart from the Gaps', async () => {
    const summary = await summaryOf({ ...cls('GapTest', 'Object o = Crypto.nope();'), ...cls('LabelTest', 'String s = System.Label.Hello;') }, ['GapTest', 'LabelTest']);
    expect(summary.gaps.find((g) => g.kind === 'gap')?.example).toBe('GapTest');
    expect(summary.methods.setup).toBe(summary.setup.reduce((n, s) => n + s.methods, 0));
  });
});
