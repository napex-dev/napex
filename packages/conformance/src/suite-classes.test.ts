import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { suiteClasses, type Case, type ScratchOrg } from '@napex/conformance';

let dir: string;
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'napex-suites-'));
  for (const suite of ['plain', 'shadow']) {
    mkdirSync(join(dir, suite));
    writeFileSync(join(dir, suite, `${suite === 'plain' ? 'A' : 'JSON'}.cls`), 'public class X {}');
  }
  writeFileSync(join(dir, 'shadow', 'shadows-platform'), '');
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

function fakeOrg() {
  const ran: string[] = [];
  const org = {
    apiVersion: '68.0',
    targetOrg: 'fake',
    rest: async () => ({ records: [] }),
    soap: async (_api: string, body: string) => {
      if (body.startsWith('<deploy>')) {
        const zip = Buffer.from(/<ZipFile>(.*)<\/ZipFile>/.exec(body)![1]!, 'base64').toString('latin1');
        ran.push(zip.includes('destructiveChanges.xml') ? 'remove' : zip.includes('JSON.cls') ? 'deploy shadow' : 'deploy plain');
        return '<id>0Af1</id>';
      }
      return '<result><done>true</done><status>Succeeded</status></result>';
    },
  } as unknown as ScratchOrg;
  return { org, ran };
}

const caseIn = (suite: string) => ({ kind: 'script', classesDir: join(dir, suite) }) as Case;

describe('suiteClasses', () => {
  it('holds classes that shadow platform names only while their own cases record', async () => {
    const { org, ran } = fakeOrg();
    const suites = suiteClasses(org, () => {});
    const cases = [caseIn('plain'), caseIn('shadow'), caseIn('shadow'), caseIn('plain')];
    await suites.deployShared(cases);
    expect(ran).toEqual(['deploy plain']);
    for (const c of cases) await suites.fit(c);
    await suites.rest();
    expect(ran).toEqual(['deploy plain', 'deploy shadow', 'remove']);
  });
});
