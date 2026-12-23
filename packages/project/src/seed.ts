// The seed folder of `--seed`: the CSV files that hold the org's existing data (docs/explanation/design/data.md).

import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { SeedError } from '@napex/stdlib';

/**
 * The seed files in a folder: `--seed` (docs/explanation/design/data.md).
 * Each `<SObject>.csv` holds that object's records. None without a folder.
 */
export function seedFiles(override?: string): { sobject: string; file: string; text: string }[] {
  const dir = override ? resolve(override) : undefined;
  if (!dir) return [];
  if (!existsSync(dir) || !statSync(dir).isDirectory()) throw new SeedError(`the seed folder ${dir} does not exist`);
  return readdirSync(dir)
    .filter((f) => f.toLowerCase().endsWith('.csv') && !f.startsWith('.'))
    .sort()
    .map((f) => ({ sobject: f.slice(0, -'.csv'.length), file: join(dir, f), text: readFileSync(join(dir, f), 'utf8') }));
}
