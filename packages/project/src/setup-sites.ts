// Setup records of the sites in source: a Site and its DomainSite for each `*.site-meta.xml` (CustomSite) and `*.digitalExperienceConfig-meta.xml`, the two Domains every org lists, and the site's Guest user (docs/explanation/design/project.md).

import type { SourceFile } from '@napex/mirror';

type Row = Record<string, string | number | boolean | null>;

/** What a site file says: the Site row, and the Guest user its name and label give. */
export interface SiteSource {
  name: string;
  label: string;
  row: Row;
}

const tag = (xml: string, name: string): string | undefined => new RegExp(`<${name}>([\\s\\S]*?)</${name}>`).exec(xml)?.[1]?.trim();
const flag = (xml: string, name: string): boolean => tag(xml, name) === 'true';

/** The Site columns a CustomSite file sets: its options, each a `<name>` that the Site calls `Options<Name>`. */
const OPTIONS: [string, string][] = [
  ['allowHomePage', 'OptionsAllowHomePage'],
  ['allowStandardIdeasPages', 'OptionsAllowStandardIdeasPages'],
  ['allowStandardLookups', 'OptionsAllowStandardLookups'],
  ['allowStandardPortalPages', 'OptionsAllowStandardPortalPages'],
  ['allowStandardSearch', 'OptionsAllowStandardSearch'],
  ['browserXssProtection', 'OptionsBrowserXssProtection'],
  ['contentSniffingProtection', 'OptionsContentSniffingProtection'],
  ['referrerPolicyOriginWhenCrossOrigin', 'OptionsReferrerPolicyOriginWhenCrossOrigin'],
];

/** The Site row of a CustomSite or DigitalExperienceConfig file. The name is the file's: a site of the new Experience Builder has no CustomSite file, only its config (SiteType ChatterNetworkPicasso). */
export function siteSource(file: SourceFile): SiteSource {
  const xml = file.text();
  const config = file.fileName.endsWith('.digitalExperienceConfig-meta.xml');
  const name = file.name;
  const label = (config ? tag(xml, 'label') : tag(xml, 'masterLabel')) ?? name;
  const prefix = config ? tag(xml.slice(xml.indexOf('<site>')), 'urlPathPrefix') : tag(xml, 'urlPathPrefix');
  const row: Row = {
    Name: name,
    MasterLabel: label,
    UrlPathPrefix: prefix ?? null,
    Subdomain: config ? null : (tag(xml, 'subdomain') ?? null),
    SiteType: config ? 'ChatterNetworkPicasso' : (tag(xml, 'siteType') ?? 'Visualforce'),
    Status: config || tag(xml, 'active') !== 'false' ? 'Active' : 'Inactive',
    ClickjackProtectionLevel: tag(xml, 'clickjackProtectionLevel') ?? null,
  };
  if (!config) for (const [element, column] of OPTIONS) row[column] = flag(xml, element);
  return { name, label, row };
}

/** The two domains every org lists: the one Experience sites answer on and the one Salesforce Sites answer on, named for the org (case tests/Tst_SiteRows). */
export function domainRows(domain: string): Row[] {
  return [
    { Domain: `${domain}.my.site.com`, DomainType: 'DNS', HttpsOption: 'CommunityAlt', OptionsHstsPreload: true },
    { Domain: `${domain}.my.salesforce-sites.com`, DomainType: 'DNS', HttpsOption: 'SitesAlt', OptionsHstsPreload: true },
  ];
}

/** The path a site answers on in its domain: its UrlPathPrefix after a slash (case tests/Tst_SiteRows). */
export const pathPrefixOf = (site: Row): string => `/${site.UrlPathPrefix ?? ''}`;

/** The domain a site answers on: Experience sites on the Community one, Salesforce Sites on the Sites one. */
export const siteDomainOption = (site: Row): string => (site.SiteType === 'Visualforce' ? 'SitesAlt' : 'CommunityAlt');
