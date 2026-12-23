import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { NODE_FLAGS } from '../src/testpool.ts';
import { main } from './cli-process.ts';


function sfdx(files: Record<string, string>) {
  const dir = mkdtempSync(join(tmpdir(), 'napex-settings-'));
  files['sfdx-project.json'] = JSON.stringify({ packageDirectories: [{ path: 'force-app' }], sourceApiVersion: '68.0' });
  for (const [path, body] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(join(dir, path), body);
  }
  return dir;
}

const napex = (cwd: string, ...args: string[]) => spawnSync(process.execPath, ['--stack-size=4000', ...NODE_FLAGS, main, ...args], { cwd, encoding: 'utf8', env: { ...process.env, NAPEX_NO_RC: '1' } });
const CLASSES = 'force-app/main/default/classes';
const test = (body: string) => `@IsTest class SettingsTest { @IsTest static void t() { ${body} } }`;
const methods = (r: { stdout: string }) => JSON.parse(r.stdout).methods as { outcome: string; notImplemented?: string }[];

describe('org settings flags', () => {
  it('creates a person account from an Account insert with LastName under --person-accounts, and not without', () => {
    const body = "Account a = new Account(LastName = 'Doe'); insert a; System.assertEquals(true, [SELECT IsPersonAccount FROM Account].IsPersonAccount);";
    const dir = sfdx({ [`${CLASSES}/SettingsTest.cls`]: test(body) });
    expect(methods(napex(dir, 'test', 'SettingsTest', '--person-accounts', '--json')).map((m) => m.outcome)).toEqual(['Pass']);
    expect(napex(dir, 'test', 'SettingsTest', '--json').status).not.toBe(0);
  });

  it('runs the plan of the setting\'s value: Enhanced Email on copies to a Task, off is a Gap naming setting and value', () => {
    const body = "Account a = new Account(Name = 'x'); insert a; insert new EmailMessage(Subject = 's', RelatedToId = a.Id, Status = '3', ToAddress = 'a@b.com');";
    const dir = sfdx({ [`${CLASSES}/SettingsTest.cls`]: test(body) });
    expect(methods(napex(dir, 'test', 'SettingsTest', '--json'))[0]!.outcome).toBe('Pass');
    const off = methods(napex(dir, 'test', 'SettingsTest', '--enhanced-email=off', '--json'))[0]!;
    expect(off.notImplemented).toContain('enhancedEmail = false');
  });

  it('opens with a setting value no recording covers, and a save is a Gap naming the setting and value', () => {
    const body = "insert new Account(Name = 'x');";
    const dir = sfdx({ [`${CLASSES}/SettingsTest.cls`]: test(body) });
    const on = napex(dir, 'test', 'SettingsTest', '--multi-currency', '--json');
    expect(on.stderr).toBe('');
    expect(methods(on)[0]!.notImplemented).toContain('multiCurrency = true (no recording covers it)');
    expect(methods(napex(dir, 'test', 'SettingsTest', '--multi-currency=off', '--json'))[0]!.outcome).toBe('Pass');
    const check = napex(dir, 'check', '--multi-currency', '--json');
    expect(check.status).toBe(0);
  });

  it('is a usage error listing the known setting flags for an unknown one', () => {
    const dir = sfdx({ [`${CLASSES}/SettingsTest.cls`]: test('') });
    const r = napex(dir, 'test', 'SettingsTest', '--enhanced-mail=off');
    expect(r.status).toBe(2);
    expect(r.stderr).toContain('unknown flag --enhanced-mail');
    expect(r.stderr).toContain('--enhanced-email');
  });

  it('gives the running user the locale and time zone of the flags', () => {
    const body = "System.assertEquals('Europe/Copenhagen', UserInfo.getTimeZone().getID()); User u = [SELECT TimeZoneSidKey, LocaleSidKey FROM User WHERE Id = :UserInfo.getUserId()]; System.assertEquals('Europe/Copenhagen', u.TimeZoneSidKey); System.assertEquals('da_DK', u.LocaleSidKey);";
    const dir = sfdx({ [`${CLASSES}/SettingsTest.cls`]: test(body) });
    expect(methods(napex(dir, 'test', 'SettingsTest', '--timezone', 'Europe/Copenhagen', '--locale', 'da_DK', '--json'))[0]!.outcome).toBe('Pass');
    expect(methods(napex(dir, 'test', 'SettingsTest', '--json'))[0]!.outcome).not.toBe('Pass');
  });
});
