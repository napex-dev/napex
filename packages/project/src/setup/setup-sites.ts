// Setup records of the sites in source: a Site and its DomainSite for each `*.site-meta.xml` (CustomSite) and `*.digitalExperienceConfig-meta.xml`, the two Domains every org lists, and the site's Guest user (docs/explanation/design/project.md).

import { childFlag, childText, type SourceFile } from '@napex/schema';

type Row = Record<string, string | number | boolean | null>;

export interface SiteSource {
  name: string;
  label: string;
  row: Row;
}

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

export function siteSource(file: SourceFile): SiteSource {
  const root = file.xml();
  const config = file.fileName.endsWith('.digitalExperienceConfig-meta.xml');
  const name = file.name;
  const tag = (element: string) => childText(root, element)?.trim();
  const label = tag(config ? 'label' : 'masterLabel') ?? name;
  const site = config ? root.children.find((c) => c.name === 'site') : root;
  const prefix = site && childText(site, 'urlPathPrefix')?.trim();
  const row: Row = {
    Name: name,
    MasterLabel: label,
    UrlPathPrefix: prefix ?? null,
    Subdomain: config ? null : (tag('subdomain') ?? null),
    SiteType: config ? 'ChatterNetworkPicasso' : (tag('siteType') ?? 'Visualforce'),
    Status: config || tag('active') !== 'false' ? 'Active' : 'Inactive',
    ClickjackProtectionLevel: tag('clickjackProtectionLevel') ?? null,
  };
  if (!config) for (const [element, column] of OPTIONS) row[column] = childFlag(root, element);
  return { name, label, row };
}

export function domainRows(domain: string): Row[] {
  return [
    { Domain: `${domain}.my.site.com`, DomainType: 'DNS', HttpsOption: 'CommunityAlt', OptionsHstsPreload: true },
    { Domain: `${domain}.my.salesforce-sites.com`, DomainType: 'DNS', HttpsOption: 'SitesAlt', OptionsHstsPreload: true },
  ];
}

export const pathPrefixOf = (site: Row): string => `/${site.UrlPathPrefix ?? ''}`;

export const siteDomainOption = (site: Row): string => (site.SiteType === 'Visualforce' ? 'SitesAlt' : 'CommunityAlt');
