import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { openProject } from '@napex/project';

function sfdx(files: Record<string, string>) {
  const dir = mkdtempSync(join(tmpdir(), 'napex-mdt-'));
  const all = { 'sfdx-project.json': JSON.stringify({ packageDirectories: [{ path: 'force-app', default: true }], sourceApiVersion: '68.0' }), ...files };
  for (const [path, body] of Object.entries(all)) {
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(join(dir, path), body);
  }
  return dir;
}

const NS = 'xmlns="http://soap.sforce.com/2006/04/metadata"';
const MAIN = 'force-app/main/default';

describe('custom metadata records of a type without an object file', () => {
  it('get no Id, so none carries the key prefix of another type', () => {
    const schema = openProject(
      sfdx({
        [`${MAIN}/objects/Known__mdt/Known__mdt.object-meta.xml`]: `<CustomObject ${NS}><label>Known</label></CustomObject>`,
        [`${MAIN}/customMetadata/Known.One.md-meta.xml`]: `<CustomMetadata ${NS}><label>One</label></CustomMetadata>`,
        [`${MAIN}/customMetadata/Unknown.One.md-meta.xml`]: `<CustomMetadata ${NS}><label>One</label></CustomMetadata>`,
      }),
    ).schema;
    expect(String(schema.customMetadata!('Known__mdt')[0]!.Id)).toMatch(/^m00/);
    expect(schema.customMetadata!('Unknown__mdt')).toEqual([expect.not.objectContaining({ Id: expect.anything() })]);
  });
});
