// Reads a scratch org's schema, read-only, into a folder for the conformance org data: `node scripts/read-org.ts <scratch-org-alias> <folder> [--object <name>]...`. With --object it reads only those objects.
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { openScratchOrg } from '../packages/conformance/src/scratch-orgs/scratch-org.ts';
import { connectOrg } from '../packages/conformance/src/scratch-orgs/connection.ts';
import { schemaFromOrg, sfSettingsFiles, writeOrgFolder } from '../packages/real-org/src/index.ts';

const { values, positionals } = parseArgs({ allowPositionals: true, options: { object: { type: 'string', multiple: true } } });
const [org, folder] = positionals;
if (!org || !folder) {
  console.error('usage: node scripts/read-org.ts <scratch-org-alias> <folder> [--object <name>]...');
  process.exit(2);
}

await openScratchOrg(org);
const { apiVersion, instanceUrl, rest } = await connectOrg(org);
const schema = await schemaFromOrg(org, apiVersion, rest, {
  instanceUrl,
  ...(values.object ? { only: values.object } : { settingsFiles: sfSettingsFiles(org) }),
  progress: (e) => process.stderr.write(`\r${e.step} ${e.done}/${e.total}   `),
});
process.stderr.write('\n');
for (const skip of schema.skipped) console.error(`skipped ${skip}`);
writeOrgFolder(resolve(folder), schema);
console.log(`${org}: ${schema.objects.length} objects, ${schema.customMetadata.size} custom metadata types with records → ${resolve(folder)}`);
