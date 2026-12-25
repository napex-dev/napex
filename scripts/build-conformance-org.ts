// Builds a default conformance org from a Dev Hub, or finishes one an earlier attempt made: `node scripts/build-conformance-org.ts <alias> --dev-hub <hub> [--days 30] [--replace]`.
import { parseArgs } from 'node:util';
import { buildConformanceOrg } from '../packages/conformance/src/scratch-orgs/org-build.ts';

const { values, positionals } = parseArgs({ allowPositionals: true, options: { 'dev-hub': { type: 'string' }, days: { type: 'string', default: '30' }, replace: { type: 'boolean', default: false } } });
const [alias] = positionals;
const devHub = values['dev-hub'];
if (!alias || !devHub) {
  console.error('usage: node scripts/build-conformance-org.ts <alias> --dev-hub <hub> [--days 30] [--replace]');
  process.exit(2);
}

try {
  const { username } = await buildConformanceOrg({ alias, devHub, days: Number(values.days), replace: values.replace });
  console.log(`${alias} is built (${username}). It joins the pool once it passes: napex conformance record --compare --target-org ${alias}`);
} catch (err) {
  console.error((err as Error).message);
  process.exit(1);
}
