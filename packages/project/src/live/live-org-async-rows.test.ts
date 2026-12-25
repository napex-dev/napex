// Async jobs of a live org against what a scratch org showed of them: their rows, and each part as a transaction of its own (cases async/001).

import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, describe, expect, it } from 'vitest';
import { openProject, readOrgData } from '../index.ts';
import { openLiveOrg } from './index.ts';

const root = mkdtempSync(join(tmpdir(), 'napex-live-async-'));
afterAll(() => rmSync(root, { recursive: true, force: true }));

const cases = fileURLToPath(new URL('../../../conformance/cases/async/', import.meta.url));
const classes = join(root, 'force-app/classes');
mkdirSync(classes, { recursive: true });
mkdirSync(join(root, 'seed'));
cpSync(join(cases, 'classes'), classes, { recursive: true });
writeFileSync(join(root, 'sfdx-project.json'), JSON.stringify({ packageDirectories: [{ path: 'force-app' }] }));
writeFileSync(
  join(classes, 'C.cls'),
  `public class C {
    @AuraEnabled public static void begin() {
      insert new List<Account>{ new Account(Name = 'Sb_Scope 1'), new Account(Name = 'Sb_Scope 2'), new Account(Name = 'Sb_Scope 3') };
      Sb_AsyncRows.later(false);
      Sb_AsyncRows.later(true);
      Database.executeBatch(new Sb_AsyncBatch(), 1);
    }
    @AuraEnabled public static List<String> saved() {
      List<String> out = new List<String>();
      for (AsyncApexJob j : [SELECT ApexClass.Name, MethodName, JobType, Status, JobItemsProcessed, TotalJobItems, NumberOfErrors, ExtendedStatus, CompletedDate, CreatedById, ParentJobId FROM AsyncApexJob]) {
        out.add(j.ApexClass.Name + ' ' + j.MethodName + ' ' + j.JobType + ' ' + j.Status + ' ' + j.JobItemsProcessed + '/' + j.TotalJobItems + ' errors=' + j.NumberOfErrors + ' ' + j.ExtendedStatus + ' done=' + (j.CompletedDate != null) + ' mine=' + (j.CreatedById == UserInfo.getUserId()) + ' parent=' + (j.ParentJobId != null));
      }
      for (Account a : [SELECT Name, Description FROM Account WHERE Name LIKE 'Sb_Async%' ORDER BY Name]) {
        out.add(a.Name + ' ' + a.Description);
      }
      return out;
    }
  }`,
);

const recorded = (JSON.parse(readFileSync(join(cases, '001-future-and-batch-rows.expected.json'), 'utf8')) as { debug: { message: string }[] }).debug.map((d) => d.message);
const later = recorded.slice(recorded.indexOf('-- later') + 1);

describe('a future method and a batch job in a live org', () => {
  it('saves and lists what the org did, the batch job and its worker rows among it', () => {
    const org = openLiveOrg(() => openProject(root), { seed: (p) => readOrgData(p, join(root, 'seed')).records });
    const call = (method: string) => org.call({ className: 'C', method, args: {}, wire: false }).outcome as { kind: string; value: string[] };
    expect(call('begin').kind).toBe('result');
    expect(call('saved').value.sort()).toEqual(recorded.slice(1, recorded.indexOf('0')).sort());
    org.runJobs();
    expect(call('saved').value.sort()).toEqual([...later].sort());
  });
});
