// Builds a standard schema from a scratch org, read-only: `node scripts/build-standard-schema.ts <scratch-org-alias> [variant]`; commit the output.
import { openScratchOrg } from '../packages/conformance/src/scratch-orgs/scratch-org.ts';
import { DEFAULT_VARIANT, settingsMismatch, variantSettings } from '../packages/conformance/src/scratch-orgs/variants.ts';
import { buildStandardSchema } from '../packages/schema/src/index.ts';
import { connectOrg } from '../packages/conformance/src/scratch-orgs/connection.ts';
import { schemaFromOrg, sfSettingsFiles } from '../packages/real-org/src/index.ts';

const [org, variant = DEFAULT_VARIANT] = process.argv.slice(2);
if (!org) {
  console.error('usage: node scripts/build-standard-schema.ts <scratch-org-alias> [variant]');
  process.exit(2);
}

await openScratchOrg(org);
const { apiVersion, instanceUrl, rest } = await connectOrg(org);
const read = await schemaFromOrg(org, apiVersion, rest, {
  instanceUrl,
  settingsFiles: sfSettingsFiles(org),
  progress: (e) => process.stderr.write(`\r${e.step} ${e.done}/${e.total}   `),
});
process.stderr.write('\n');

const mismatch = settingsMismatch(variantSettings(variant), read.settings ?? {});
if (mismatch.length) {
  console.error(`${org} is not an org of the ${variant} variant: ${mismatch.join('; ')}`);
  process.exit(1);
}
for (const skip of read.skipped) console.error(`skipped ${skip}`);
const { manifest } = buildStandardSchema(read, variant);
const fields = manifest.objects.reduce((n, o) => n + o.fields, 0);
console.log(`${variant} v${manifest.apiVersion}: ${manifest.objects.length} standard objects, ${fields} fields`);
