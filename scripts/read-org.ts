// Reads a scratch org's schema, read-only, into a folder for the conformance org data: `node scripts/read-org.ts <scratch-org-alias> <folder>`.
import { resolve } from 'node:path';
import { openScratchOrg } from '../packages/conformance/src/scratch-orgs/scratch-org.ts';
import { schemaFromOrg, connectOrg, sfSettingsFiles, writeOrgFolder } from '../packages/real-org/src/index.ts';

const [org, folder] = process.argv.slice(2);
if (!org || !folder) {
  console.error('usage: node scripts/read-org.ts <scratch-org-alias> <folder>');
  process.exit(2);
}

await openScratchOrg(org);
const { apiVersion, instanceUrl, rest } = await connectOrg(org);
const schema = await schemaFromOrg(org, apiVersion, rest, {
  instanceUrl,
  settingsFiles: sfSettingsFiles(org),
  progress: (e) => process.stderr.write(`\r${e.step} ${e.done}/${e.total}   `),
});
process.stderr.write('\n');
for (const skip of schema.skipped) console.error(`skipped ${skip}`);
writeOrgFolder(resolve(folder), schema);
console.log(`${org}: ${schema.objects.length} objects, ${schema.customMetadata.size} custom metadata types with records → ${resolve(folder)}`);
