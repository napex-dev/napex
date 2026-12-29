import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { checkCase, compileUnits, listCases, newCase, recordCompileCase, sharedDeploys, type ScratchOrg } from '@napex/conformance';

const SOURCE = `// what the org refuses
// next class
public class Sb_Fine { void f() { String s = 'a'; } }
// next class
// apiVersion: 66.0
public class Sb_Refused { void f() { String s = 1; } }
`;

function written(recorded: unknown, source = SOURCE) {
  const dir = mkdtempSync(join(tmpdir(), 'napex-compile-'));
  mkdirSync(join(dir, 'compile'));
  const id = newCase(dir, 'compile', 'one');
  writeFileSync(join(dir, id), source);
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

  it('keeps every problem of a class, and passes only where all of them are found', async () => {
    const two = 'public class Sb_Two {\n  void f() { String s = 1; }\n  void g() { Integer i = true; }\n}\n';
    const first = { message: 'Illegal assignment from Integer to String', line: 2 };
    const second = { message: 'Illegal assignment from Boolean to Integer', line: 3 };
    const failure = (p: typeof first) => `<componentFailures><fullName>Sb_Two</fullName><lineNumber>${p.line}</lineNumber><problem>${p.message}</problem></componentFailures>`;
    const org = {
      apiVersion: '68.0',
      soap: async (_api: string, body: string) => (body.startsWith('<deploy>') ? '<id>0Af</id>' : `<done>true</done><status>Failed</status>${failure(first)}${failure(second)}`),
    } as unknown as ScratchOrg;
    const recorded = await recordCompileCase(written(null, two), org);
    expect(recorded.classes).toEqual([{ name: 'Sb_Two', problem: first, others: [second] }]);
    expect(checkCase(written(recorded, two))).toMatchObject({ status: 'pass' });
    const elsewhere = { ...recorded, classes: [{ name: 'Sb_Two', problem: first, others: [{ ...second, line: 9 }] }] };
    expect(checkCase(written(elsewhere, two))).toMatchObject({ status: 'fail', diff: [expect.stringContaining('line 9'), expect.stringContaining('line 3')] });
  });

  it('shares a deploy between cases whose names neither clash nor hide a platform name', () => {
    const dir = mkdtempSync(join(tmpdir(), 'napex-compile-'));
    mkdirSync(join(dir, 'compile'));
    const add = (slug: string, ...names: string[]) => writeFileSync(join(dir, newCase(dir, 'compile', slug)), names.map((n) => `public class ${n} {}\n`).join('// next class\n'));
    add('a', 'Sb_A', 'Sb_B');
    add('b', 'Sb_C');
    add('clash', 'Sb_a');
    add('hides', 'Exception');
    const shared = (most?: number) => sharedDeploys(listCases(undefined, dir), most).map((d) => d.map((m) => m.c.id.slice(12, -12)));
    expect(shared()).toEqual([['a', 'b'], ['clash']]);
    expect(shared(2)).toEqual([['a'], ['b', 'clash']]);
  });
});
