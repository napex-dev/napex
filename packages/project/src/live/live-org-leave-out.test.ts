import { describe, expect, it } from 'vitest';
import { openProject } from '@napex/project';
import { openLiveOrg } from '@napex/project/live';
import { flagsOf, projectFolder } from '../../test/project-folder.ts';

const folder = projectFolder({
  'force-app/flows/Stops.flow-meta.xml': '<Flow xmlns="http://soap.sforce.com/2006/04/metadata"><label>Stops</label><processType>AutoLaunchedFlow</processType><status>Active</status><screens><name>Step</name></screens><start><connector><targetReference>Step</targetReference></connector><object>Account</object><recordTriggerType>Create</recordTriggerType><triggerType>RecordAfterSave</triggerType></start></Flow>',
  'force-app/classes/Saves.cls': "public class Saves { @AuraEnabled public static void go() { insert new Account(Name = 'a'); } }",
});
const call = (...argv: string[]) => openLiveOrg(() => openProject(folder, flagsOf(folder, ...argv)), { seed: () => [] }).call({ className: 'Saves', method: 'go', args: {}, wire: false });

describe('a flow that Napex cannot run, in a live org', () => {
  it('is a Gap that names the flag', () => {
    expect(call().outcome).toEqual({ kind: 'gap', message: expect.stringContaining('To run without it: --leave-out Flow:Stops') });
  });

  it('left out, lets the call go on with a warning', () => {
    const { outcome, warnings } = call('--leave-out', 'Flow:Stops');
    expect(outcome.kind).toBe('result');
    expect(warnings).toEqual(['Flow:Stops was left out, and this run would have started it']);
  });
});
