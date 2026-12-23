// What each page tells search engines and language models about itself, as schema.org data.
import { version } from '../../../package.json';
import { changedAt } from './changed.ts';
import { REPO } from './docs.ts';
import { pagesOf, sections, urlOf } from './nav.ts';
import { seoOf } from './seo.ts';

const SITE = 'https://napex.dev';
const project = { '@type': 'Organization', '@id': `${SITE}/#organization`, name: 'Napex', url: `${SITE}/`, logo: `${SITE}/icon.svg`, sameAs: [REPO, 'https://www.npmjs.com/package/@napex/cli'] };
const software = {
  '@type': 'SoftwareApplication', '@id': `${SITE}/#software`, name: 'Napex', url: `${SITE}/`,
  description: 'An open-source Apex interpreter and test runner. It runs Salesforce Apex tests and previews Lightning web components locally, without an org or a deploy.',
  applicationCategory: 'DeveloperApplication', operatingSystem: 'macOS, Linux, Windows', softwareRequirements: 'Node.js 24 or newer', softwareVersion: version,
  downloadUrl: 'https://www.npmjs.com/package/@napex/cli', license: 'https://www.apache.org/licenses/LICENSE-2.0', isAccessibleForFree: true,
  offers: { '@type': 'Offer', price: 0, priceCurrency: 'USD' }, publisher: { '@id': project['@id'] },
};
const website = { '@type': 'WebSite', '@id': `${SITE}/#website`, name: 'Napex', url: `${SITE}/`, publisher: { '@id': project['@id'] } };

export const homeSchema = [project, website, software];

export function docSchema(id: string): object[] {
  const { title, description } = seoOf(id), url = SITE + urlOf(id);
  const parent = sections.flatMap((section) => section.pages).find(([, , under]) => under?.some(([child]) => child === id));
  const name = sections.flatMap(pagesOf).find(([page]) => page === id)![1];
  const trail = [['Docs', `${SITE}/tutorials/getting-started`], ...(parent ? [[parent[1], SITE + urlOf(parent[0])]] : []), [name, url]];
  return [
    project,
    { '@type': 'TechArticle', headline: title.replace(/ \| Napex$/, ''), description, url, mainEntityOfPage: url, inLanguage: 'en', dateModified: changedAt(id), image: `${SITE}/social-preview.png`, about: { '@type': 'SoftwareApplication', name: 'Napex', url: `${SITE}/` }, author: { '@id': project['@id'] }, publisher: { '@id': project['@id'] } },
    { '@type': 'BreadcrumbList', itemListElement: trail.map(([label, item], i) => ({ '@type': 'ListItem', position: i + 1, name: label, item })) },
  ];
}
