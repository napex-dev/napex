// Setup records of the users every org has besides the running user: Automated Process, an integration user, and a Guest user for each site in source (docs/explanation/design/project.md).

import { domainRows, pathPrefixOf, siteDomainOption, type SiteSource } from './setup-sites.ts';

type Row = Record<string, string | number | boolean | null>;

export const ORG_ID_LOWER = '<org>';

export interface SetupBuilder {
  add(sobject: string, row: Row): void;
  idOf(prefix: string): string;
  find(sobject: string, key: string, name: string): Row | undefined;
  rows(sobject: string): Row[];
  runningUser: string;
}

function automatedProcess(b: SetupBuilder): Row {
  return {
    Id: b.idOf('005'),
    Username: `autoproc@${ORG_ID_LOWER}`,
    FirstName: 'Automated',
    LastName: 'Process',
    Name: 'Automated Process',
    Alias: 'autoproc',
    Email: `noreply@${ORG_ID_LOWER}`,
    CommunityNickname: 'automatedprocess',
    IsActive: true,
    TimeZoneSidKey: 'America/Los_Angeles',
    LocaleSidKey: 'en_US',
    LanguageLocaleKey: 'en_US',
    EmailEncodingKey: 'UTF-8',
    UserType: 'AutomatedProcess',
  };
}

function integrationUser(b: SetupBuilder): Row {
  return {
    Id: b.idOf('005'),
    Username: `integration@${ORG_ID_LOWER}.com`,
    FirstName: 'Integration',
    LastName: 'User',
    Name: 'Integration User',
    Alias: 'integ',
    Email: 'noreply@example.com',
    CommunityNickname: 'integration',
    IsActive: true,
    TimeZoneSidKey: 'America/Los_Angeles',
    LocaleSidKey: 'en_US',
    LanguageLocaleKey: 'en_US',
    EmailEncodingKey: 'UTF-8',
    UserType: 'Standard',
    ProfileId: b.find('Profile', 'Name', 'Minimum Access - API Only Integrations')?.Id ?? null,
  };
}

function guestProfile(b: SetupBuilder, label: string): string {
  const name = `${label} Profile`;
  const own = b.find('Profile', 'Name', name);
  if (own) return String(own.Id);
  let license = b.find('UserLicense', 'Name', 'Guest User License');
  if (!license) {
    license = { Id: b.idOf('100'), Name: 'Guest User License', MasterLabel: 'Guest License', LicenseDefinitionKey: 'PID_Guest_User', Status: 'Active' };
    b.add('UserLicense', license);
  }
  const profile = { Id: b.idOf('00e'), Name: name, UserType: 'Guest', UserLicenseId: license.Id! };
  b.add('Profile', profile);
  return profile.Id;
}

function guestUser(b: SetupBuilder, site: SiteSource): Row {
  const username = `${site.name.toLowerCase()}@${ORG_ID_LOWER}.org.force.com`;
  return {
    Id: b.idOf('005'),
    Username: username,
    FirstName: site.label,
    LastName: 'Site Guest User',
    Name: `${site.label} Site Guest User`,
    Alias: 'guest',
    Email: username,
    CommunityNickname: site.name,
    IsActive: true,
    TimeZoneSidKey: 'GMT',
    LocaleSidKey: 'en_US',
    LanguageLocaleKey: 'en_US',
    EmailEncodingKey: 'UTF-8',
    UserType: 'Guest',
    ProfileId: guestProfile(b, site.label),
  };
}

export function addSites(b: SetupBuilder, sites: SiteSource[]): void {
  if (!sites.length) return;
  const domains: Row[] = domainRows('napex').map((d) => ({ Id: b.idOf('0I4'), ...d }));
  for (const d of domains) b.add('Domain', d);
  for (const site of sites) {
    const guest = guestUser(b, site);
    b.add('User', guest);
    const row: Row = { Id: b.idOf('0DM'), ...site.row, GuestUserId: guest.Id!, AdminId: b.runningUser, GuestRecordDefaultOwnerId: b.runningUser };
    b.add('Site', row);
    const domain = domains.find((d) => d.HttpsOption === siteDomainOption(row))!;
    b.add('DomainSite', { Id: b.idOf('0Jf'), SiteId: row.Id!, DomainId: domain.Id!, PathPrefix: pathPrefixOf(row) });
  }
}

export function addBuiltInUsers(b: SetupBuilder): void {
  b.add('User', automatedProcess(b));
  b.add('User', integrationUser(b));
}
