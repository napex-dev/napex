import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { PLATFORM, STANDARD, SavePlan, standardPlan, type PlatformFamily } from '@napex/stdlib';
import { caseNameProblems, listCases, missingTableCases, platformFiles, stalePlanProbes, planFieldProblems, tableCases, tableShapeProblems } from '@napex/conformance';

// Repository checks over the platform layer: its tables, its plans' probes, and its plans under each org variant. They test the layer's upkeep, not what a plan does; that is tested through cases only.

const phase = () => {};
const family = (plans: Record<string, SavePlan>, object = 'Account'): PlatformFamily => ({ family: 'test', objects: [{ object, plans }] });

describe('the tables of the platform layer', () => {
  const table = [
    '// The test family.',
    '//',
    '// | Behaviour | Phase | Org setting | Case | Documentation |',
    '// | --- | --- | --- | --- | --- |',
    '// | Makes a thing | write | none | `dml/001-insert-sets-id.apex`, dml/002-id-is-a-string | https://example.com |',
    '// | Makes another | afterTriggers | none | dml/999-nothing | https://example.com |',
    '',
    "import x from 'y';",
    '// | Not | in | the | table | header |',
  ].join('\n');

  it('names the cases of every row', () => {
    expect(tableCases(table)).toEqual(['dml/001-insert-sets-id.apex', 'dml/002-id-is-a-string', 'dml/999-nothing']);
  });

  it('fails on a table naming a case that does not exist', () => {
    const dir = mkdtempSync(join(tmpdir(), 'platform-table-'));
    writeFileSync(join(dir, 'test-family.ts'), table);
    const problems = missingTableCases(platformFiles(dir), listCases());
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain('test-family.ts');
    expect(problems[0]).toContain('dml/999-nothing');
  });

  it('passes on a table whose cases exist', () => {
    const dir = mkdtempSync(join(tmpdir(), 'platform-table-'));
    writeFileSync(join(dir, 'ok.ts'), '// ok\n// | A | write | none | dml/001-insert-sets-id | doc |\n');
    expect(missingTableCases(platformFiles(dir), listCases())).toEqual([]);
  });

  it('fails on a table without the standard header and separator, or an opening line of another form', () => {
    const dir = mkdtempSync(join(tmpdir(), 'platform-shape-'));
    writeFileSync(join(dir, 'bad.ts'), '// The platform layer, bad: x.\n//\n// | behaviour | phase | org setting | case | documentation |\n// | a | b | c | dml/001 | d |\n');
    writeFileSync(join(dir, 'good.ts'), '// Platform layer, family Good: x.\n//\n// | Behaviour | Phase | Org setting | Case | Documentation |\n// | --- | --- | --- | --- | --- |\n// | a | b | c | dml/001 | d |\n');
    const problems = tableShapeProblems(platformFiles(dir));
    expect(problems.filter((p) => p.includes('bad.ts'))).toHaveLength(3);
    expect(problems.filter((p) => p.includes('good.ts'))).toEqual([]);
  });

  it('fails on a case named in code that is not in the table, or written more than once', () => {
    const dir = mkdtempSync(join(tmpdir(), 'platform-literals-'));
    writeFileSync(join(dir, 'family.ts'), [
      '// Platform layer, family Test: x.',
      '//',
      '// | Behaviour | Phase | Org setting | Case | Documentation |',
      '// | --- | --- | --- | --- | --- |',
      '// | a | b | c | dml/001 | d |',
      '',
      "const PROBE = 'dml/001-insert-sets-id.apex';",
      "const OTHER = 'dml/002-id-is-a-string.apex';",
      "const again = { plain: 'dml/001' };",
      "const twice = { plain: 'dml/001' };",
    ].join('\n'));
    const problems = caseNameProblems(platformFiles(dir), listCases());
    expect(problems.filter((p) => p.includes('dml/002'))).toHaveLength(1);
    expect(problems.filter((p) => p.includes('dml/002'))[0]).toContain('not in the table');
    expect(problems.filter((p) => p.includes('dml/001'))).toHaveLength(1);
    expect(problems.filter((p) => p.includes('dml/001'))[0]).toContain('3 times');
  });

  it('every case a platform file names in code is in its table, once', () => {
    expect(caseNameProblems(platformFiles(), listCases())).toEqual([]);
  });

  it('every table of the platform layer has the standard shape', () => {
    expect(tableShapeProblems(platformFiles())).toEqual([]);
  });

  it('fails on a citation that names more than one case', () => {
    const dir = mkdtempSync(join(tmpdir(), 'platform-table-'));
    writeFileSync(join(dir, 'twice.ts'), '// twice\n// | A | write | none | plans/001 | doc |\n');
    const cases = mkdtempSync(join(tmpdir(), 'ambiguous-cases-'));
    mkdirSync(join(cases, 'plans'));
    for (const n of ['001-a', '001-b']) {
      writeFileSync(join(cases, 'plans', `${n}.apex`), 'System.debug(1);\n');
      writeFileSync(join(cases, 'plans', `${n}.expected.json`), '{}');
    }
    const problems = missingTableCases(platformFiles(dir), listCases(undefined, cases));
    expect(problems).toHaveLength(1);
    expect(problems[0]).toMatch(/plans\/001.*more than one case.*plans\/001-a.*plans\/001-b/);
  });

  it('every table of the platform layer names cases that exist', () => {
    expect(missingTableCases(platformFiles(), listCases())).toEqual([]);
  });
});

describe('plans and the plan probe that pinned them', () => {
  const probes = (header: string) => {
    const dir = mkdtempSync(join(tmpdir(), 'probe-cases-'));
    mkdirSync(join(dir, 'plans'));
    writeFileSync(join(dir, 'plans', '001-probe.apex'), `${header}\nSystem.debug(1);\n`);
    writeFileSync(join(dir, 'plans', '001-probe.expected.json'), '{}');
    return listCases(undefined, dir);
  };
  const plan = STANDARD.before('write', phase, { touches: [] }).pinnedBy('plans/001-probe.apex');

  it('lists a plan whose probe predates a phase of the standard plan', () => {
    const without = standardPlan.filter((n) => n !== 'afterSaveFlows').join(', ');
    const problems = stalePlanProbes([family({ insert: plan })], probes(`// standard: ${without}`));
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain('Account insert');
    expect(problems[0]).toContain('afterSaveFlows');
  });

  it('does not list a plan whose probe was recorded with the whole standard plan', () => {
    expect(stalePlanProbes([family({ insert: plan })], probes(`// standard: ${standardPlan.join(', ')}`))).toEqual([]);
  });

  it('lists a plan whose probe records no standard plan, or does not exist', () => {
    expect(stalePlanProbes([family({ insert: plan })], probes('// nothing'))[0]).toContain('no `// standard:` header');
    expect(stalePlanProbes([family({ insert: plan.pinnedBy('plans/404.apex') })], probes('// x'))[0]).toContain('does not exist');
  });

  it('lists a plan that names no probe, but not a plain verb', () => {
    const unpinned = STANDARD.before('write', phase, { touches: [] });
    const layer: PlatformFamily[] = [{ family: 'test', objects: [{ object: 'Account', plans: { insert: unpinned, update: { plain: 'plans/001-probe.apex' } } }], created: [{ object: 'Contact', by: 'Account', plans: { insert: unpinned } }] }];
    const problems = stalePlanProbes(layer, probes(`// standard: ${standardPlan.join(', ')}`));
    expect(problems).toHaveLength(2);
    expect(problems[0]).toContain('Account insert');
    expect(problems[0]).toContain('names no plan probe');
    expect(problems[1]).toContain('Contact created by Account insert');
  });

  it('every plan of the platform layer has a current probe', () => {
    expect(stalePlanProbes(PLATFORM, listCases())).toEqual([]);
  });
});

describe('plans under each org variant', () => {
  it('fails on a difference touching a field its variant mirror lacks', () => {
    const leaks = STANDARD.after('write', phase, { when: 'enhancedEmail', touches: ['PersonContactId'] });
    const problems = planFieldProblems([family({ insert: leaks })]);
    // One line per variant without the field: the default org and the other variants without Person Accounts, not the person-accounts one.
    expect(problems.length).toBeGreaterThan(0);
    expect(problems.every((p) => p.includes('PersonContactId'))).toBe(true);
    expect(problems.some((p) => p.includes('default'))).toBe(true);
    expect(problems.some((p) => p.includes('person-accounts'))).toBe(false);
  });

  it('passes when the difference needs the setting that brings the field', () => {
    const fine = STANDARD.after('write', phase, { when: 'personAccounts', touches: ['PersonContactId'] });
    expect(planFieldProblems([family({ insert: fine })])).toEqual([]);
  });

  it('passes on a field every variant has', () => {
    expect(planFieldProblems([family({ insert: STANDARD.after('write', phase, { touches: ['Name'] }) })])).toEqual([]);
  });

  it('every plan of the platform layer touches only fields its variants have', () => {
    expect(planFieldProblems(PLATFORM)).toEqual([]);
  });
});
