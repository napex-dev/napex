import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { NODE_FLAGS } from '../src/testpool.ts';
import { main } from './cli-process.ts';

// --default-duplicate-rules, from the command line and from .napexrc, reaches an Account insert in a run.

const dir = mkdtempSync(join(tmpdir(), 'napex-dupes-'));
writeFileSync(join(dir, 'sfdx-project.json'), JSON.stringify({ packageDirectories: [{ path: 'force-app' }], sourceApiVersion: '68.0' }));
mkdirSync(join(dir, 'force-app/classes'), { recursive: true });
writeFileSync(
  join(dir, 'force-app/classes/DupeTest.cls'),
  `@IsTest private class DupeTest {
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
);

const run = (method: string, ...args: string[]) =>
  spawnSync(process.execPath, ['--stack-size=4000', ...NODE_FLAGS, main, 'test', `DupeTest.${method}`, '--json', ...args], { cwd: dir, encoding: 'utf8', env: { ...process.env, NAPEX_NO_RC: '' } });

describe('--default-duplicate-rules', () => {
  it('lets two identical Accounts in without the flag', () => {
    expect(run('identical').status).toBe(0);
  });

  it('stops the second insert with a Gap naming the matching rule and its fuzzy method, never a silent allow', () => {
    const stopped = run('identical', '--default-duplicate-rules');
    expect(stopped.status).not.toBe(0);
    const out = stopped.stdout + stopped.stderr;
    expect(out).toContain('Standard_Account_Duplicate_Rule');
    expect(out).toContain('the fuzzy matching method CompanyName on Name in the matching rule Standard_Account_Match_Rule_v1_0');
    expect(out).not.toContain('Duplicate Alert');
    expect(run('allowed', '--default-duplicate-rules').status).not.toBe(0);
  });

  it('lets the first insert in, as no stored record can be compared', () => {
    expect(run('single', '--default-duplicate-rules').status).toBe(0);
  });

  it('is read from .napexrc', () => {
    writeFileSync(join(dir, '.napexrc'), '--default-duplicate-rules\n');
    try {
      expect(run('identical').status).not.toBe(0);
    } finally {
      writeFileSync(join(dir, '.napexrc'), '');
    }
  });
});
