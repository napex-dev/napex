// A static resource kept as a folder: a deploy zips it, so its row is there but the bytes the org would hold are a Gap.

import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { assembleRun, openProject } from '@napex/project';

const root = mkdtempSync(join(tmpdir(), 'napex-resource-'));
afterAll(() => rmSync(root, { recursive: true, force: true }));

function write(path: string, text: string): void {
  mkdirSync(dirname(join(root, path)), { recursive: true });
  writeFileSync(join(root, path), text);
}

const meta = (type: string) => `<?xml version="1.0" encoding="UTF-8"?><StaticResource xmlns="http://soap.sforce.com/2006/04/metadata"><cacheControl>Private</cacheControl><contentType>${type}</contentType></StaticResource>`;

write('sfdx-project.json', JSON.stringify({ packageDirectories: [{ path: 'force-app' }] }));
write('force-app/staticresources/Kit.resource-meta.xml', meta('application/zip'));
write('force-app/staticresources/Kit/readme.txt', 'hello');
write(
  'force-app/classes/KitTest.cls',
  `@IsTest public class KitTest {
    static StaticResource kit() { return [SELECT Name, Body, BodyLength FROM StaticResource WHERE Name = 'Kit']; }
    @IsTest static void body() { System.assertNotEquals(null, kit().Body.toString()); }
    @IsTest static void length() { System.assert(kit().BodyLength > 0); }
    @IsTest static void unread() { StaticResource r = kit(); System.assertEquals('Kit', r.Name); System.assert(r.Body != null); System.assertEquals('Kit', r.clone().Name); }
  }`,
);

describe('a static resource kept as a folder', () => {
  it('has a row whose Body and BodyLength are a Gap when they are read', () => {
    const run = assembleRun(openProject(root), {});
    const methods = run.forClass('KitTest', () => {}).runTests('KitTest').methods;
    expect(methods.map((m) => [m.name, m.outcome, m.notImplemented?.replace(/ \(.*/, '')])).toEqual([
      ['body', 'Fail', 'not implemented: the Body of the static resource Kit, a folder a deploy zips'],
      ['length', 'Fail', 'not implemented: the Body of the static resource Kit, a folder a deploy zips'],
      ['unread', 'Pass', undefined],
    ]);
  });
});
