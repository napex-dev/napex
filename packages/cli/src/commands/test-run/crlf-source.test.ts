// A project with CRLF line endings names and counts the same lines and columns as with LF.
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { put } from '../../../test/cli-process.ts';
import { napex } from '../../../test/command-run.ts';

const CLASSES = 'force-app/main/default/classes';

const FILES: Record<string, string> = {
  'sfdx-project.json': JSON.stringify({ packageDirectories: [{ path: 'force-app', default: true }], sourceApiVersion: '68.0' }),
  '.napexrc': '# the project\n--allow-gaps\n',
  [`${CLASSES}/Invoices.cls`]: `public class Invoices {
  public static Integer total(Integer n) {
    if (n > 0) {
      return n;
    }
    return 0;
  }
}
`,
  [`${CLASSES}/InvoicesTest.cls`]: `@IsTest class InvoicesTest {
  @IsTest static void adds() {
    System.assertEquals(2, Invoices.total(1));
  }
}
`,
  [`${CLASSES}/GapTest.cls`]: '@IsTest class GapTest {\n  @IsTest static void t() {\n    Object o = Crypto.nope();\n  }\n}\n',
};

function projectWith(eol: string): string {
  const dir = mkdtempSync(join(tmpdir(), 'napex-eol-'));
  for (const [path, body] of Object.entries(FILES)) put(dir, path, body.replaceAll('\n', eol));
  return dir;
}

async function testAll(eol: string) {
  const cwd = projectWith(eol);
  const r = await napex(cwd, ['test', '--all', '--coverage', '--lcov', 'reports/lcov.info', '--junit', 'reports/junit.xml'], {});
  const report = (name: string) => readFileSync(join(cwd, 'reports', name), 'utf8');
  return { status: r.status, lcov: report('lcov.info'), junit: report('junit.xml').replace(/ time="[^"]*"/g, '').replace(/napex-eol-\w+/g, 'project') };
}

describe('source with CRLF line endings', () => {
  it('gives the status, the stack traces and the covered lines of the same source with LF', async () => {
    const lf = await testAll('\n');
    const crlf = await testAll('\r\n');
    expect(crlf).toEqual(lf);
    expect(crlf.status).toBe(1);
    expect(crlf.junit).toContain('Class.InvoicesTest.adds: line 3, column 1');
    expect(crlf.junit).toContain('<skipped');
    expect(crlf.lcov).toContain('SF:force-app/main/default/classes/Invoices.cls\nDA:2,1\nDA:3,1\nDA:4,1\nDA:6,0\n');
  });
});
