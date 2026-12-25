import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { checkCase, compileUnits, listCases, newCase, recordCompileCase, type ScratchOrg } from '@napex/conformance';

const SOURCE = `// what the org refuses
// next class
public class Sb_Fine { void f() { String s = 'a'; } }
// next class
// apiVersion: 66.0
public class Sb_Refused { void f() { String s = 1; } }
`;

function written(recorded: unknown) {
  const dir = mkdtempSync(join(tmpdir(), 'napex-compile-'));
  mkdirSync(join(dir, 'compile'));
  const id = newCase(dir, 'compile', 'one');
  writeFileSync(join(dir, id), SOURCE);
  writeFileSync(join(dir, id.replace('.compile.cls', '.expected.json')), JSON.stringify(recorded));
  return listCases(undefined, dir)[0]!;
}

const recording = (problem: unknown) => ({ apiVersion: '68.0', classes: [{ name: 'Sb_Fine', problem: null }, { name: 'Sb_Refused', problem }] });

describe('a case of classes the compiler takes or refuses', () => {
  it('is listed as its own kind, its classes apart', () => {
    const c = written(recording(null));
    expect(c).toMatchObject({ kind: 'compile', id: 'compile/001-one.compile.cls' });
    expect(compileUnits(SOURCE).map((u) => [u.name, u.apiVersion])).toEqual([['Sb_Fine', null], ['Sb_Refused', 66]]);
  });

  it('passes where each class is refused as recorded, with the message and the line', () => {
    expect(checkCase(written(recording({ message: 'Illegal assignment from Integer to String', line: 2 })))).toMatchObject({ status: 'pass' });
    expect(checkCase(written(recording(null)))).toMatchObject({ status: 'fail', diff: [expect.stringContaining('Sb_Refused')] });
  });

  it('records what a check-only deploy reports', async () => {
    const c = written(recording(null));
    const sent: string[] = [];
    const org = {
      apiVersion: '68.0',
      soap: async (_api: string, body: string) => {
        sent.push(body);
        return body.startsWith('<deploy>')
          ? '<id>0Af</id>'
          : '<done>true</done><status>Failed</status><componentFailures><fullName>Sb_Refused</fullName><lineNumber>2</lineNumber><problem>Illegal assignment from Integer to String</problem></componentFailures>';
      },
    } as unknown as ScratchOrg;
    expect(await recordCompileCase(c, org)).toEqual(recording({ message: 'Illegal assignment from Integer to String', line: 2 }));
    expect(sent[0]).toContain('<checkOnly>true</checkOnly>');
  });
});
