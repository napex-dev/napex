import { parseArgs } from 'node:util';
import { openScratchOrg, type ScratchOrg } from '../packages/conformance/src/scratch-orgs/scratch-org.ts';
import { STANDARD_DIR, standardLabelsOf, writeStandardLabels, type LabelledObject } from '../packages/schema/src/index.ts';
import { xmlElements, xmlText } from '../packages/conformance/src/scratch-orgs/connection.ts';

const { values, positionals: aliases } = parseArgs({ allowPositionals: true, options: { language: { type: 'string', multiple: true } } });
if (!aliases.length) {
  console.error('usage: node --experimental-transform-types scripts/build-standard-labels.ts <scratch-org-alias>... [--language <code>]...');
  process.exit(2);
}

const BATCH = 50;
const AT_ONCE = 6;
const NESTED = /<(fields|recordTypeInfos|namedLayoutInfos|childRelationships|actionOverrides)>[\s\S]*?<\/\1>/g;

interface Described {
  name: string;
  fields: { name: string; picklistValues: { value: string; active: boolean }[] }[];
}

async function describedIn(org: ScratchOrg, language: string, names: readonly string[]): Promise<LabelledObject[]> {
  const xml = await org.soap('partner', `<describeSObjects>${names.map((n) => `<sObjectType>${n}</sObjectType>`).join('')}</describeSObjects>`, `<LocaleOptions><language>${language}</language></LocaleOptions>`);
  const found = xmlElements(xml, 'result').map((result): LabelledObject => {
    const plain = result.replace(/<picklistValues>[\s\S]*?<\/picklistValues>/g, '');
    const own = plain.replace(NESTED, '');
    return {
      name: xmlText(own, 'name')!,
      label: xmlText(own, 'label'),
      labelPlural: xmlText(own, 'labelPlural'),
      customSetting: xmlText(own, 'customSetting') === 'true',
      fields: Object.fromEntries(xmlElements(plain, 'fields').map((f) => [xmlText(f, 'name')!, xmlText(f, 'label')!])),
    };
  });
  if (found.length !== names.length) throw new Error(`${org.targetOrg} described ${found.length} of ${names.length} objects in ${language}`);
  return found;
}

const orgs = await Promise.all(aliases.map((alias) => openScratchOrg(alias)));
const [first] = orgs;
if (orgs.some((org) => org.apiVersion !== first!.apiVersion)) throw new Error('the orgs are not of one API version');
const user = (await first!.rest('/sobjects/User/describe')) as Described;
const languages = user.fields.find((f) => f.name === 'LanguageLocaleKey')!.picklistValues.filter((p) => p.active && p.value !== 'en_US').map((p) => p.value);
const names = await Promise.all(orgs.map(async (org) => ((await org.rest('/sobjects')) as { sobjects: { name: string }[] }).sobjects.map((o) => o.name)));

async function labelledIn(org: ScratchOrg, language: string, all: readonly string[]): Promise<LabelledObject[]> {
  const found: LabelledObject[] = [];
  let next = 0;
  const lane = async () => {
    while (next < all.length) {
      const start = next;
      next += BATCH;
      found.push(...(await describedIn(org, language, all.slice(start, start + BATCH))));
    }
  };
  await Promise.all(Array.from({ length: AT_ONCE }, lane));
  return found;
}

for (const language of values.language ?? languages) {
  if (!languages.includes(language)) throw new Error(`the org has no language ${language}`);
  const labels = standardLabelsOf((await Promise.all(orgs.map((org, i) => labelledIn(org, language, names[i]!)))).flat());
  writeStandardLabels(first!.apiVersion, language, labels, STANDARD_DIR);
  console.log(`${language} v${first!.apiVersion}: labels of ${Object.keys(labels.objects).length} standard objects and ${Object.keys(labels.customKinds).length} kinds of custom object`);
}
