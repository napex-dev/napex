// Writes what was read from an org to a folder, one file per object, custom metadata type and setup object, for a maintainer to copy from (conformance org data, docs/explanation/design/project.md).
//   objects/<Name>.json            one SObject's schema
//   customMetadata/<Type>.json     one custom metadata type's records
//   records/<Object>.json          a setup object's records
//   org.json                       the org's domain and the user it was read as

import { existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Mirror } from '@napex/mirror';

const ORG_FILE = 'org.json';
const json = (v: unknown) => `${JSON.stringify(v, null, 2)}\n`;

/** Replaces what an earlier reading left in `dir`. The folder must be empty or hold such a reading. */
export function writeOrgFolder(dir: string, mirror: Mirror): void {
  if (existsSync(dir) && readdirSync(dir).length && !existsSync(join(dir, ORG_FILE))) {
    throw new Error(`${dir} is not empty and holds no ${ORG_FILE}; choose another folder`);
  }
  for (const sub of ['objects', 'customMetadata', 'records']) rmSync(join(dir, sub), { recursive: true, force: true });
  mkdirSync(join(dir, 'objects'), { recursive: true });
  for (const o of [...mirror.objects].sort((a, b) => a.name.localeCompare(b.name))) writeFileSync(join(dir, 'objects', `${o.name}.json`), json(o));
  const writeSet = (sub: string, sets: Map<string, unknown> | undefined) => {
    if (!sets?.size) return;
    mkdirSync(join(dir, sub));
    for (const [name, rows] of [...sets].sort(([a], [b]) => a.localeCompare(b))) writeFileSync(join(dir, sub, `${name}.json`), json(rows));
  };
  writeSet('customMetadata', mirror.customMetadata);
  writeSet('records', mirror.records);
  writeFileSync(join(dir, ORG_FILE), json({ ...(mirror.orgDomain ? { orgDomain: mirror.orgDomain } : {}), ...(mirror.runningUser ? { runningUser: mirror.runningUser } : {}) }));
}
