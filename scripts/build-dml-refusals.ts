import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { STANDARD_DIR, dmlRefusalsFile, openStandardSchema } from '../packages/schema/src/index.ts';
import { answersTo, classesOf } from './compile-hunt.ts';

const OPERATIONS = ['insert', 'update', 'upsert', 'delete', 'undelete'];
const apiVersion = '68.0';
const variant = 'default';

const schema = openStandardSchema(apiVersion, variant);
const names = schema.index.objects.map((o) => o.name).sort((a, b) => a.localeCompare(b));
const probes = names.flatMap((name) => OPERATIONS.map((op) => `(${name} p0) { ${op} p0; }`));
const answers = await answersTo(mkdtempSync(join(tmpdir(), 'dml-refusals-')), 'dml-refusals', () => classesOf('Sb_Dr', [{ stem: 'Object', probes }]));
const refused: Record<string, string[]> = {};
for (const { line, org } of answers) {
  const [, name, op] = /^\((\w+) p0\) \{ (\w+) p0; \}$/.exec(line)!;
  if (/DML operation \w+ not allowed on/.test(org ?? '')) (refused[name!] ??= []).push(op!);
}
writeFileSync(join(STANDARD_DIR, dmlRefusalsFile(apiVersion, variant)), `${JSON.stringify(refused)}\n`);
console.log(`${names.length} objects, ${Object.keys(refused).length} refuse an operation`);
