import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { openScratchOrg } from '../packages/conformance/src/scratch-orgs/scratch-org.ts';
import { DEFAULT_VARIANT } from '../packages/conformance/src/scratch-orgs/variants.ts';
import { STANDARD_DIR, describeFactsFile, openStandardSchema } from '../packages/schema/src/index.ts';
import { connectOrg } from '../packages/conformance/src/scratch-orgs/connection.ts';

const [org, variant = DEFAULT_VARIANT] = process.argv.slice(2);
if (!org) {
  console.error('usage: node --experimental-transform-types scripts/build-describe-facts.ts <scratch-org-alias> [variant]');
  process.exit(2);
}

const FLAGS = ['activateable', 'compactLayoutable', 'deepCloneable', 'feedEnabled', 'isInterface', 'layoutable', 'mergeable', 'mruEnabled', 'queryable', 'replicateable', 'retrieveable', 'searchLayoutable', 'searchable', 'triggerable', 'undeletable'];
const TEXTS = ['associateEntityType', 'associateParentEntity', 'implementedBy', 'implementsInterfaces'];
const REST_ONLY_URLS = new Set(['uiDetailTemplate', 'uiEditTemplate', 'uiNewRecord']);
const WRITES = `for (Schema.SObjectType t : Schema.getGlobalDescribe().values()) {
  Schema.DescribeSObjectResult d = t.getDescribe();
  if (!d.isCustom()) System.debug('writes:' + d.getName() + ':' + (d.isCreateable() ? 'create,' : '') + (d.isUpdateable() ? 'edit,' : '') + (d.isDeletable() ? 'delete' : ''));
}`;

await openScratchOrg(org);
const { apiVersion, rest } = await connectOrg(org);
const names = openStandardSchema(apiVersion, variant).sobjectNames();
const scripts = mkdtempSync(join(tmpdir(), 'napex-describe-'));
writeFileSync(join(scripts, 'writes.apex'), WRITES);
const run = JSON.parse(execFileSync('sf', ['apex', 'run', '-o', org, '-f', join(scripts, 'writes.apex'), '--json'], { encoding: 'utf8', maxBuffer: 1 << 28 })) as { result: { logs: string } };
rmSync(scripts, { recursive: true });
const writes = new Map([...run.result.logs.matchAll(/\|DEBUG\|writes:(\w+):([\w,]*)$/gm)].map((m) => [m[1]!, m[2]!.split(',').filter(Boolean)]));

interface Rest extends Record<string, unknown> {
  name: string;
  urls: Record<string, string>;
  childRelationships: { childSObject: string; field: string; junctionIdListNames: string[]; junctionReferenceTo: string[] }[];
}
const facts: Record<string, unknown> = {};
for (let i = 0; i < names.length; i += 25) {
  const res = (await rest('/composite/batch', { batchRequests: names.slice(i, i + 25).map((n) => ({ method: 'GET', url: `v${apiVersion}/sobjects/${n}/describe` })) })) as { results: { statusCode: number; result: Rest }[] };
  for (const { statusCode, result: d } of res.results) {
    if (statusCode !== 200 || !writes.has(d.name)) continue;
    const prefix = `/services/data/v${apiVersion}/`;
    const junctions = d.childRelationships
      .filter((c) => c.junctionIdListNames.length || c.junctionReferenceTo.length)
      .map((c) => ({ childSObject: c.childSObject, field: c.field, junctionIdListNames: c.junctionIdListNames, junctionReferenceTo: c.junctionReferenceTo }));
    facts[d.name] = {
      flags: FLAGS.filter((f) => d[f] === true),
      writes: writes.get(d.name),
      urls: Object.entries(d.urls)
        .filter(([key]) => !REST_ONLY_URLS.has(key))
        .map(([key, url]) => [key, url.replace(prefix, '')]),
      ...Object.fromEntries(TEXTS.filter((t) => d[t] !== null).map((t) => [t, d[t]])),
      ...(junctions.length && { junctions }),
    };
  }
}
writeFileSync(join(STANDARD_DIR, describeFactsFile(apiVersion, variant)), gzipSync(JSON.stringify(facts), { level: 9 }));
console.log(`${variant} v${apiVersion}: describe facts of ${Object.keys(facts).length} of ${names.length} standard objects`);
