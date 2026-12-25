import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { openProject } from '@napex/project';
import { openLiveOrg, type CallReport, type LiveOrg } from '@napex/project/live';

const root = mkdtempSync(join(tmpdir(), 'napex-live-finish-'));
afterAll(() => rmSync(root, { recursive: true, force: true }));

function write(path: string, text: string): void {
  mkdirSync(dirname(join(root, path)), { recursive: true });
  writeFileSync(join(root, path), text);
}

write('sfdx-project.json', JSON.stringify({ packageDirectories: [{ path: 'force-app' }] }));
write(
  'force-app/objects/Fired__e/Fired__e.object-meta.xml',
  '<?xml version="1.0" encoding="UTF-8"?>\n<CustomObject xmlns="http://soap.sforce.com/2006/04/metadata"><deploymentStatus>Deployed</deploymentStatus><eventType>StandardVolume</eventType><label>Fired</label><pluralLabel>Fired</pluralLabel></CustomObject>',
);
write(
  'force-app/layouts/Account-Account Layout.layout-meta.xml',
  '<?xml version="1.0" encoding="UTF-8"?>\n<Layout xmlns="http://soap.sforce.com/2006/04/metadata"><layoutSections><label>Account</label><layoutColumns><layoutItems><behavior>Required</behavior><field>Name</field></layoutItems></layoutColumns></layoutSections></Layout>',
);
write(
  'force-app/triggers/AccountTrigger.trigger',
  `trigger AccountTrigger on Account (after insert) {
    for (Account a : Trigger.new) {
      if (a.Name.startsWith('queues')) System.enqueueJob(new Follow(false));
      if (a.Name.startsWith('publishes')) EventBus.publish(new Fired__e());
      if (a.Name.endsWith('and fails')) a.addError('refused');
    }
  }`,
);
write(
  'force-app/classes/Follow.cls',
  `public class Follow implements Queueable {
    Boolean publishes;
    public Follow(Boolean publishes) { this.publishes = publishes; }
    public void execute(QueueableContext context) {
      insert new Account(Name = 'followed');
      if (publishes) EventBus.publish(new Fired__e());
    }
  }`,
);
write(
  'force-app/classes/C.cls',
  `public class C {
    @AuraEnabled(cacheable=true) public static void cached() { System.enqueueJob(new Follow(false)); }
    @AuraEnabled public static void enqueue() { System.enqueueJob(new Follow(true)); }
    @AuraEnabled public static void publish() { EventBus.publish(new Fired__e()); }
    @AuraEnabled public static Integer jobRows() { return [SELECT COUNT() FROM AsyncApexJob]; }
  }`,
);

let org: LiveOrg;
beforeEach(() => {
  org = openLiveOrg(() => openProject(root), { seed: () => [] });
});

const call = (method: string): CallReport => org.call({ className: 'C', method, args: {}, wire: false });
const create = (name: string): CallReport => org.uiCall({ adapter: 'lightning/uiRecordApi.createRecord', args: { recordInput: { apiName: 'Account', fields: { Name: name } } } });
const names = (): string[] => org.records('Account').records.map((r) => r.name);

describe('the jobs a transaction queued', () => {
  it('run after a UI API write whose trigger queued them', () => {
    expect(create('queues').outcome.kind).toBe('result');
    expect(org.pendingJobs).toBe(true);
    expect(names()).toEqual(['queues']);
    expect(org.runJobs().map((j) => [j.name, j.outcome.kind])).toEqual([['Follow (Queueable)', 'result']]);
    expect(names()).toEqual(['followed', 'queues']);
  });

  it('are gone with a UI API write that fails', () => {
    expect(create('queues and fails').outcome).toMatchObject({ kind: 'error', error: { body: { output: { errors: [{ message: 'refused' }] } } } });
    expect(org.pendingJobs).toBe(false);
    expect(names()).toEqual([]);
    expect(call('jobRows').outcome).toEqual({ kind: 'result', value: 0 });
  });

  it('are a Gap in a cacheable method, which keeps nothing', () => {
    expect(call('cached').outcome).toEqual({ kind: 'gap', message: 'not implemented: an async job queued by a cacheable=true method' });
    expect(org.pendingJobs).toBe(false);
    expect(call('jobRows').outcome).toEqual({ kind: 'result', value: 0 });
  });
});

describe('a published event', () => {
  const unrun = 'Fired__e was published; its triggers and flows do not run in a component preview';

  it('is warned about after a call', () => {
    expect(call('publish')).toMatchObject({ outcome: { kind: 'result' }, warnings: [unrun] });
  });

  it('is warned about after a UI API write', () => {
    expect(create('publishes')).toMatchObject({ outcome: { kind: 'result' }, warnings: expect.arrayContaining([unrun]) });
  });

  it('is warned about after a job', () => {
    expect(call('enqueue')).toMatchObject({ outcome: { kind: 'result' }, warnings: [] });
    expect(org.runJobs()).toMatchObject([{ outcome: { kind: 'result' }, warnings: [unrun] }]);
  });
});
