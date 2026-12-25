import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { openProject } from '@napex/project';

function put(dir: string, path: string, body: string) {
  mkdirSync(dirname(join(dir, path)), { recursive: true });
  writeFileSync(join(dir, path), body);
}

const visibility = (recordType: string, isDefault: boolean) => `<recordTypeVisibilities><default>${isDefault}</default><recordType>${recordType}</recordType><visible>true</visible></recordTypeVisibilities>`;
const profile = (...visibilities: string[]) => `<?xml version="1.0" encoding="UTF-8"?><Profile xmlns="http://soap.sforce.com/2006/04/metadata">${visibilities.join('')}</Profile>`;
const recordType = (name: string) => `<RecordType xmlns="http://soap.sforce.com/2006/04/metadata"><fullName>${name}</fullName><active>true</active><label>${name}</label></RecordType>`;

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

const access = (files: Record<string, string>) => openProject(project(files)).schema.sobject!('Two__c')!.recordTypeAccess!;
const PROFILES = 'force-app/main/default/profiles';

describe('what the source says of record types', () => {
  it('is read by the name the org gives each profile, without what is not visible', () => {
    const invisible = visibility('Two__c.First', true).replace('<visible>true', '<visible>false');
    const { profiles } = access({
      [`${PROFILES}/Admin.profile-meta.xml`]: profile(invisible, visibility('Two__c.Second', false)),
      [`${PROFILES}/Standard.profile-meta.xml`]: profile(visibility('Two__c.First', true)),
    });
    expect(profiles).toEqual({ 'System Administrator': { visible: ['second'] }, 'Standard User': { default: 'first', visible: ['first'] } });
  });

  it('holds nothing of an Admin profile that lists no record type, and an entry for another profile that lists none', () => {
    const { profiles } = access({ [`${PROFILES}/Admin.profile-meta.xml`]: profile(), [`${PROFILES}/Bare.profile-meta.xml`]: profile() });
    expect(profiles).toEqual({ Bare: { visible: [] } });
  });
});
