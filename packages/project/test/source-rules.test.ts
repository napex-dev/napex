import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { openSession } from '../../cli/src/testrun.ts';
import { openProject } from '@napex/project';

const xmlns = 'xmlns="http://soap.sforce.com/2006/04/metadata"';
const rule = (name: string, formula: string, message: string) => `<ValidationRule ${xmlns}><fullName>${name}</fullName><active>true</active><errorConditionFormula>${formula}</errorConditionFormula><errorMessage>${message}</errorMessage></ValidationRule>`;
const RULE_OBJECT = `<CustomObject ${xmlns}><label>Rule</label></CustomObject>`;

/** An sfdx project with a second source folder, with these files under it. */
function project(files: Record<string, string>): string {
  const dir = mkdtempSync(join(tmpdir(), 'napex-source-rules-'));
  const put = (rel: string, content: string) => {
    mkdirSync(dirname(join(dir, rel)), { recursive: true });
    writeFileSync(join(dir, rel), content);
  };
  put('sfdx-project.json', JSON.stringify({ packageDirectories: [{ path: 'force-app' }, { path: 'extra' }], sourceApiVersion: '68.0' }));
  put('force-app/objects/Rule__c/Rule__c.object-meta.xml', RULE_OBJECT);
  put('extra/.keep', '');
  for (const [rel, content] of Object.entries(files)) put(rel, content);
  return dir;
}

describe('rules of a project', () => {
  it('come from the source folders only, a later folder replacing the rule of the same name in an earlier one', () => {
    const dir = project({
      'force-app/objects/Rule__c/validationRules/In_Source.validationRule-meta.xml': rule('In_Source', 'false', 'first folder'),
      'force-app/objects/Rule__c/validationRules/Added.validationRule-meta.xml': rule('Added', 'true', 'not deployed yet'),
      'extra/objects/Rule__c/validationRules/In_Source.validationRule-meta.xml': rule('In_Source', 'true', 'second folder'),
    });
    const o = openProject(dir).schema.sobject!('rule__c')!;
    expect(o.validationRules).toEqual([
      { name: 'Added', formula: 'true', message: 'not deployed yet' },
      { name: 'In_Source', formula: 'true', message: 'second folder' },
    ]);
  });

  it('run on a save, and a save of an object with other rules in the org raises no warning', () => {
    const dir = project({
      'force-app/objects/Rule__c/validationRules/In_Source.validationRule-meta.xml': rule('In_Source', 'Name = "refused"', 'Refused.'),
      'force-app/classes/RuleTest.cls': `@IsTest private class RuleTest {
  @IsTest static void savesTwice() { insert new Rule__c(Name = 'a'); insert new Rule__c(Name = 'b'); System.assertEquals(2, [SELECT COUNT() FROM Rule__c]); }
  @IsTest static void sourceRuleRuns() { System.assertEquals('Refused.', Database.insert(new Rule__c(Name = 'refused'), false).getErrors()[0].getMessage()); }
}`,
    });
    const result = openSession({ folder: dir }).run('RuleTest');
    expect(result.methods.map((m) => [m.name, m.outcome, m.message])).toEqual([['savesTwice', 'Pass', null], ['sourceRuleRuns', 'Pass', null]]);
    expect(result.warnings).toBeUndefined();
  });
});
