import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { memoryTree } from '@napex/mirror';
import { openProject, readProfileRecordTypeDefaults } from '@napex/project';

function put(dir: string, path: string, body: string) {
  mkdirSync(dirname(join(dir, path)), { recursive: true });
  writeFileSync(join(dir, path), body);
}

const visibility = (recordType: string, isDefault: boolean) => `<recordTypeVisibilities><default>${isDefault}</default><recordType>${recordType}</recordType><visible>true</visible></recordTypeVisibilities>`;
const profile = (...visibilities: string[]) => `<?xml version="1.0" encoding="UTF-8"?><Profile xmlns="http://soap.sforce.com/2006/04/metadata">${visibilities.join('')}</Profile>`;
const recordType = (name: string) => `<RecordType xmlns="http://soap.sforce.com/2006/04/metadata"><fullName>${name}</fullName><active>true</active><label>${name}</label></RecordType>`;

/** A project with an object of two record types and the Admin profile that makes the second one the default (case dml/343). */
function project(extra: Record<string, string> = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'napex-profile-'));
  put(dir, 'sfdx-project.json', JSON.stringify({ packageDirectories: [{ path: 'force-app', default: true }], sourceApiVersion: '68.0' }));
  const objects = 'force-app/main/default/objects/Two__c';
  put(dir, `${objects}/Two__c.object-meta.xml`, '<CustomObject xmlns="http://soap.sforce.com/2006/04/metadata"><label>Two</label><pluralLabel>Twos</pluralLabel><nameField><label>N</label><type>Text</type></nameField><deploymentStatus>Deployed</deploymentStatus><sharingModel>ReadWrite</sharingModel></CustomObject>');
  put(dir, `${objects}/recordTypes/First.recordType-meta.xml`, recordType('First'));
  put(dir, `${objects}/recordTypes/Second.recordType-meta.xml`, recordType('Second'));
  for (const [path, body] of Object.entries(extra)) put(dir, path, body);
  return dir;
}

describe('the running user\'s default record types from the Admin profile', () => {
  it('reads the record types an Admin profile marks default, by object, without CumulusCI tokens', () => {
    const tree = memoryTree({ 'profiles/Admin.profile-meta.xml': profile(visibility('Two__c.First', false), visibility('Two__c.Second', true), visibility('%%%NAMESPACE%%%Other__c.%%%NAMESPACE%%%Kind', true)) });
    expect([...readProfileRecordTypeDefaults([{ tree }])]).toEqual([['two__c', 'second'], ['other__c', 'kind']]);
  });

  it('ignores a profile that is not Admin', () => {
    const tree = memoryTree({ 'profiles/Other.profile-meta.xml': profile(visibility('Two__c.Second', true)) });
    expect(readProfileRecordTypeDefaults([{ tree }]).size).toBe(0);
  });

  it('keeps the project\'s default over a library\'s, and a later folder\'s over an earlier one\'s', () => {
    const admin = (name: string) => memoryTree({ 'profiles/Admin.profile-meta.xml': profile(visibility(`Two__c.${name}`, true)) });
    expect(readProfileRecordTypeDefaults([{ tree: admin('First') }, { tree: admin('Second') }]).get('two__c')).toBe('second');
    expect(readProfileRecordTypeDefaults([{ tree: admin('First') }, { tree: admin('Second'), namespace: 'lib' }]).get('two__c')).toBe('first');
  });

  it('marks that record type as the default of the object in the schema, and no other', () => {
    const dir = project({ 'force-app/main/default/profiles/Admin.profile-meta.xml': profile(visibility('Two__c.Second', true)) });
    const types = openProject(dir).schema.sobject!('Two__c')!.recordTypes!;
    expect(types.filter((r) => r.default).map((r) => r.developerName)).toEqual(['Second']);
  });

  it('leaves the schema as it is without such a profile', () => {
    const types = openProject(project()).schema.sobject!('Two__c')!.recordTypes!;
    expect(types.some((r) => r.developerName === 'Second' && r.default)).toBe(false);
  });
});
