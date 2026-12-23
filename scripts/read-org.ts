// Maintainer script: reads a scratch org's schema into a folder, to copy the conformance org data from (packages/conformance/org/README.md).
//   node scripts/read-org.ts <scratch-org-alias> <folder>
// Reads only. Refuses an org that is not a scratch org. Writes objects/, customMetadata/, records/ and org.json into the folder.
import { resolve } from 'node:path';
import { openScratchOrg } from '../packages/conformance/src/scratch-org.ts';
import { mirrorFromOrg, sfRest, sfSettingsFiles, writeOrgFolder } from '../packages/org-reader/src/index.ts';

const [org, folder] = process.argv.slice(2);
if (!org || !folder) {
  console.error('usage: node scripts/read-org.ts <scratch-org-alias> <folder>');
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
for (const skip of mirror.skipped) console.error(`skipped ${skip}`);
writeOrgFolder(resolve(folder), mirror);
console.log(`${org}: ${mirror.objects.length} objects, ${mirror.customMetadata.size} custom metadata types with records → ${resolve(folder)}`);
