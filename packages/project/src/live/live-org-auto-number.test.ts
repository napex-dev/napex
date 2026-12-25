// Auto numbers and compile errors in a live org: the numbering over calls, failed calls, reload, reset and the record API (docs/explanation/design/preview.md, docs/explanation/design/language.md).

import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { openProject, readOrgData } from '@napex/project';
import { openLiveOrg, type Json, type LiveOrg } from '@napex/project/live';

const root = mkdtempSync(join(tmpdir(), 'napex-live-auto-'));
afterAll(() => rmSync(root, { recursive: true, force: true }));

function write(path: string, text: string): void {
  mkdirSync(dirname(join(root, path)), { recursive: true });
  writeFileSync(join(root, path), text);
}
const xml = (tag: string, body: string) => `<?xml version="1.0" encoding="UTF-8"?>\n<${tag} xmlns="http://soap.sforce.com/2006/04/metadata">${body}</${tag}>`;

const CONTROLLER = `public class C {
  @AuraEnabled public static String make() { Ticket__c t = new Ticket__c(); insert t; return [SELECT Name FROM Ticket__c WHERE Id = :t.Id].Name; }
  @AuraEnabled public static void makeThenFail() { insert new Ticket__c(); Integer x = 1 / 0; }
}`;

write('sfdx-project.json', JSON.stringify({ packageDirectories: [{ path: 'force-app' }] }));
write(
  'force-app/objects/Ticket__c/Ticket__c.object-meta.xml',
  xml('CustomObject', '<label>Ticket</label><pluralLabel>Tickets</pluralLabel><nameField><label>Ticket Number</label><type>AutoNumber</type><displayFormat>T-{0000}</displayFormat></nameField><deploymentStatus>Deployed</deploymentStatus><sharingModel>ReadWrite</sharingModel>'),
);
write('force-app/layouts/Ticket__c-Ticket__c Layout.layout-meta.xml', xml('Layout', '<layoutSections><label>Main</label><layoutColumns><layoutItems><behavior>Edit</behavior><field>Name</field></layoutItems></layoutColumns></layoutSections>'));
write('seed/Ticket__c.csv', 'Id,Name\na005B2000000001QAA,T-0007\na005B2000000002QAA,T-0002\n');

let org: LiveOrg;
beforeEach(() => {
  write('force-app/classes/C.cls', CONTROLLER);
  org = openLiveOrg(
    () => openProject(root, { keyPrefixes: { Ticket__c: 'a00' } }),
    { seed: (project) => readOrgData(project, join(root, 'seed')).records },
  );
});

const call = (method: string) => org.call({ className: 'C', method, args: {}, wire: false }).outcome;
const make = (): Json => {
  const outcome = call('make');
  if (outcome.kind !== 'result') throw new Error(JSON.stringify(outcome));
  return outcome.value;
};
const ui = (adapter: string, args: { [name: string]: Json }): any => {
  const { outcome } = org.uiCall({ adapter, args });
  if (outcome.kind !== 'result') throw new Error(JSON.stringify(outcome));
  return outcome.value;
};

describe('auto numbers in a live org', () => {
  it('goes on from the highest number of the seed, from one call to the next', () => {
    expect([make(), make(), make()]).toEqual(['T-0008', 'T-0009', 'T-0010']);
  });

  it('leaves the number of a failed call used up', () => {
    expect(make()).toBe('T-0008');
    expect(call('makeThenFail').kind).toBe('error');
    expect(make()).toBe('T-0010');
  });

  it('keeps the count across a reload and starts again on reset', () => {
    make();
    org.reload();
    expect(make()).toBe('T-0009');
    org.reset();
    expect(make()).toBe('T-0008');
  });

  it('gives the number from createRecord and getRecord', () => {
    const created = ui('lightning/uiRecordApi.createRecord', { recordInput: { apiName: 'Ticket__c', fields: {} } });
    expect(created.fields.Name.value).toBe('T-0008');
    const got = ui('lightning/uiRecordApi.getRecord', { recordId: created.id, fields: ['Ticket__c.Name'] });
    expect(got.fields.Name.value).toBe('T-0008');
  });
});

describe('a method Apex does not have', () => {
  it('is a compile problem of the preview, with its file and line', () => {
    write('force-app/classes/C.cls', `public class C {
  @AuraEnabled public static void make() {
    new List<String>().push('a');
  }
}`);
    org.reload();
    const problem = { message: expect.stringContaining('push'), file: expect.stringMatching(/C\.cls$/), line: 3 };
    expect(call('make')).toEqual({ kind: 'problem', ...problem });
    expect(org.check('C')).toEqual(problem);
  });
});
