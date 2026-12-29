import { openScratchOrg } from '../packages/conformance/src/scratch-orgs/scratch-org.ts';
import { platformMethodsOf, writePlatformMethods } from '../packages/schema/src/index.ts';

const [alias] = process.argv.slice(2);
if (!alias) {
  console.error('usage: node --experimental-transform-types scripts/build-platform-methods.ts <scratch-org-alias>');
  process.exit(2);
}

const org = await openScratchOrg(alias);
const { publicDeclarations } = (await org.rest('/tooling/completions?type=apex')) as { publicDeclarations: Parameters<typeof platformMethodsOf>[0] };
const methods = platformMethodsOf(publicDeclarations);
writePlatformMethods(org.apiVersion, methods);
console.log(`v${org.apiVersion}: methods of ${Object.keys(methods).length} platform types`);
