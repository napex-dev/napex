import { describe, expect, it } from 'vitest';
import { checkProject } from '../check/index.ts';
import { flagsOf, projectFolder, testRun } from '../../test/project-folder.ts';

const CLASSES = 'force-app/main/default/classes';
const test = (body: string) => `@IsTest class SettingsTest { @IsTest static void t() { ${body} } }`;
const sfdx = (body: string) => projectFolder({ [`${CLASSES}/SettingsTest.cls`]: test(body) });
const methods = async (dir: string, ...args: string[]) => (await testRun(dir, 'SettingsTest', { flags: flagsOf(dir, ...args) })).classes[0]!.methods;

describe('org settings flags', () => {
  it('creates a person account from an Account insert with LastName under --person-accounts, and not without', async () => {
    const body = "Account a = new Account(LastName = 'Doe'); insert a; System.assertEquals(true, [SELECT IsPersonAccount FROM Account].IsPersonAccount);";
    const dir = sfdx(body);
    expect((await methods(dir, '--person-accounts')).map((m) => m.outcome)).toEqual(['Pass']);
    expect((await testRun(dir, 'SettingsTest')).passed).toBe(false);
  });

  it('runs the plan of the setting\'s value: Enhanced Email on copies to a Task, off is a Gap naming setting and value', async () => {
    const body = "Account a = new Account(Name = 'x'); insert a; insert new EmailMessage(Subject = 's', RelatedToId = a.Id, Status = '3', ToAddress = 'a@b.com');";
    const dir = sfdx(body);
    expect((await methods(dir))[0]!.outcome).toBe('Pass');
    const off = (await methods(dir, '--enhanced-email=off'))[0]!;
    expect(off.notImplemented).toContain('enhancedEmail = false');
  });

  it('opens with a setting value no recording covers, and a save is a Gap naming the setting and value', async () => {
    const body = "insert new Account(Name = 'x');";
    const dir = sfdx(body);
    expect((await methods(dir, '--multi-currency'))[0]!.notImplemented).toContain('multiCurrency = true (no recording covers it)');
    expect((await methods(dir, '--multi-currency=off'))[0]!.outcome).toBe('Pass');
    const { problems, missing } = await checkProject({ folder: dir, flags: flagsOf(dir, '--multi-currency') });
    expect([problems, missing]).toEqual([[], []]);
  });

  it('gives the running user the locale and time zone of the flags', async () => {
    const body = "System.assertEquals('Europe/Copenhagen', UserInfo.getTimeZone().getID()); User u = [SELECT TimeZoneSidKey, LocaleSidKey FROM User WHERE Id = :UserInfo.getUserId()]; System.assertEquals('Europe/Copenhagen', u.TimeZoneSidKey); System.assertEquals('da_DK', u.LocaleSidKey);";
    const dir = sfdx(body);
    expect((await methods(dir, '--timezone', 'Europe/Copenhagen', '--locale', 'da_DK'))[0]!.outcome).toBe('Pass');
    expect((await methods(dir))[0]!.outcome).not.toBe('Pass');
  });
});
