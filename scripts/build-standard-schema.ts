// Maintainer script: builds the standard schema of an org variant at the scratch org's API version (docs/explanation/design/project.md).
//   node scripts/build-standard-schema.ts <scratch-org-alias> [variant]
// Reads only. Refuses an org that is not a scratch org, or whose settings are not the variant's.
// Writes packages/mirror/standard/<variant>/v<apiVersion>.json.gz and .manifest.json; commit both.
import { openScratchOrg } from '../packages/conformance/src/scratch-org.ts';
import { DEFAULT_VARIANT, settingsMismatch, variantSettings } from '../packages/conformance/src/variants.ts';
import { buildStandardSchema } from '../packages/mirror/src/index.ts';
import { mirrorFromOrg, sfRest, sfSettingsFiles } from '../packages/org-reader/src/index.ts';

const [org, variant = DEFAULT_VARIANT] = process.argv.slice(2);
if (!org) {
  console.error('usage: node scripts/build-standard-schema.ts <scratch-org-alias> [variant]');
  process.exit(2);
}

await openScratchOrg(org);
const { apiVersion, instanceUrl, rest } = await sfRest(org);
const mirror = await mirrorFromOrg(org, apiVersion, rest, {
  instanceUrl,
  settingsFiles: sfSettingsFiles(org),
  progress: (e) => process.stderr.write(`\r${e.step} ${e.done}/${e.total}   `),
});
process.stderr.write('\n');

const mismatch = settingsMismatch(variantSettings(variant), mirror.settings ?? {});
if (mismatch.length) {
  console.error(`${org} is not an org of the ${variant} variant: ${mismatch.join('; ')}`);
  process.exit(1);
}
for (const skip of mirror.skipped) console.error(`skipped ${skip}`);
const { manifest } = buildStandardSchema(mirror, variant);
const fields = manifest.objects.reduce((n, o) => n + o.fields, 0);
console.log(`${variant} v${manifest.apiVersion}: ${manifest.objects.length} standard objects, ${fields} fields`);
