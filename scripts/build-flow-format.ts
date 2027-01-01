import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { metadataWsdl } from '../packages/conformance/src/scratch-orgs/connection.ts';
import { FORMAT_FILE, USAGE_FILE } from '../packages/conformance/src/flows/flow-format.ts';
import { typesText } from '../packages/conformance/src/flows/type-text.ts';
import { usageOf } from '../packages/conformance/src/flows/usage-count.ts';
import { formatOfWsdl } from '../packages/conformance/src/flows/wsdl.ts';

const TYPES_FILE = fileURLToPath(new URL('../packages/conformance/src/flows/flow-types.ts', import.meta.url));
const USAGE = `node --experimental-transform-types scripts/build-flow-format.ts <scratch-org-alias | metadata.wsdl>
node --experimental-transform-types scripts/build-flow-format.ts --usage <folder of retrieved flows>`;

const [first, folder] = process.argv.slice(2);

const wsdlFrom = async (source: string): Promise<string> => (existsSync(source) ? readFileSync(source, 'utf8') : metadataWsdl(source));

if (!first || (first === '--usage' && !folder)) {
  console.error(USAGE);
  process.exit(2);
}

if (first === '--usage') {
  const files = readdirSync(folder!, { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.flow-meta.xml'));
  if (!files.length) throw new Error(`${folder} holds no .flow-meta.xml file`);
  const usage = usageOf(files.map((f) => readFileSync(join(folder!, f), 'utf8')));
  writeFileSync(USAGE_FILE, `${JSON.stringify(usage, null, 1)}\n`);
  console.log(`counted ${usage.flows} flows`);
} else {
  const format = formatOfWsdl(await wsdlFrom(first));
  writeFileSync(FORMAT_FILE, `${JSON.stringify(format)}\n`);
  writeFileSync(TYPES_FILE, typesText(format));
  console.log(`API ${format.apiVersion}: ${Object.keys(format.types).length} types, ${Object.keys(format.enums).length} enums`);
}
