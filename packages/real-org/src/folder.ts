// Writes what was read from an org to a folder, one file per object, custom metadata type and setup object, for a maintainer to copy from.
import { existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { ReadSchema } from '@napex/schema';

const ORG_FILE = 'org.json';
const json = (v: unknown) => `${JSON.stringify(v, null, 2)}\n`;

export function writeOrgFolder(dir: string, schema: ReadSchema): void {
  if (existsSync(dir) && readdirSync(dir).length && !existsSync(join(dir, ORG_FILE))) {
    throw new Error(`${dir} is not empty and holds no ${ORG_FILE}; choose another folder`);
  }
  for (const sub of ['objects', 'customMetadata', 'records']) rmSync(join(dir, sub), { recursive: true, force: true });
  mkdirSync(join(dir, 'objects'), { recursive: true });
  for (const o of [...schema.objects].sort((a, b) => a.name.localeCompare(b.name))) writeFileSync(join(dir, 'objects', `${o.name}.json`), json(o));
  const writeSet = (sub: string, sets: Map<string, unknown> | undefined) => {
    if (!sets?.size) return;
    mkdirSync(join(dir, sub));
    for (const [name, rows] of [...sets].sort(([a], [b]) => a.localeCompare(b))) writeFileSync(join(dir, sub, `${name}.json`), json(rows));
  };
  writeSet('customMetadata', schema.customMetadata);
  writeSet('records', schema.records);
  writeFileSync(join(dir, ORG_FILE), json({ ...(schema.orgDomain ? { orgDomain: schema.orgDomain } : {}), ...(schema.runningUser ? { runningUser: schema.runningUser } : {}) }));
}
