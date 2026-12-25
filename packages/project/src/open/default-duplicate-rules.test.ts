import { describe, expect, it } from 'vitest';
import { projectFolder, testRun } from '../../test/project-folder.ts';

const dir = projectFolder({
  'force-app/classes/DupeTest.cls': `@IsTest private class DupeTest {
  @IsTest static void identical() {
    insert new Account(Name = 'Acme');
    insert new Account(Name = 'Acme');
  }
  @IsTest static void single() {
    insert new Account(Name = 'Acme');
  }
  @IsTest static void allowed() {
    insert new Account(Name = 'Acme');
    Database.DMLOptions o = new Database.DMLOptions();
    o.duplicateRuleHeader.allowSave = true;
    Database.insert(new Account(Name = 'Acme'), o);
  }
}`,
});

async function run(method: string, defaultDuplicateRules = false) {
  const { passed, classes } = await testRun(dir, `DupeTest.${method}`, { flags: { defaultDuplicateRules } });
  return { passed, said: classes[0]!.methods.map((m) => m.notImplemented ?? m.message ?? '').join('') };
}

describe('--default-duplicate-rules', () => {
  it('lets two identical Accounts in without the flag', async () => {
    expect(await run('identical')).toEqual({ passed: true, said: '' });
  });

  it('stops the second insert with a Gap naming the matching rule, whose items no org gives, never a silent allow', async () => {
    const { passed, said: out } = await run('identical', true);
    expect(passed).toBe(false);
    expect(out).toContain('Standard_Account_Duplicate_Rule');
    expect(out).toContain('the items of the matching rule Standard_Account_Match_Rule_v1_0, which the source does not give');
    expect(out).not.toContain('Duplicate Alert');
    expect((await run('allowed', true)).passed).toBe(false);
  });

  it('lets the first insert in, as no stored record can be compared', async () => {
    expect((await run('single', true)).passed).toBe(true);
  });
});
