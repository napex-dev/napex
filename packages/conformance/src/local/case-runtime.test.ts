import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { checkCase, listCases } from '@napex/conformance';

let dir: string;
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'napex-cases-'));
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

const write = (path: string, text: string) => {
  mkdirSync(dirname(join(dir, path)), { recursive: true });
  writeFileSync(join(dir, path), text);
};

function testCase(area: string, name: string, body: string) {
  write(`${area}/${name}.cls`, `@IsTest\nprivate class ${name} {\n  @IsTest static void runs() {\n    ${body}\n  }\n}\n`);
  write(`${area}/${name}.expected.json`, JSON.stringify({ apiVersion: '68.0', compiled: true, compileProblem: null, methods: [{ name: 'runs', outcome: 'Pass', message: null, stackTrace: null }] }));
}

const statuses = () => listCases(undefined, dir).map((c) => checkCase(c).status);

describe('checkCase over several cases', () => {
  it('finds a class that the case does not name directly', () => {
    write('a/classes/Helper.cls', "public class Helper implements Callable {\n  public Object call(String action, Map<String, Object> args) {\n    return 'found';\n  }\n}\n");
    testCase('a', 'Tst_ByName', "Callable c = (Callable) Type.forName('Hel' + 'per').newInstance();\n    System.assertEquals('found', c.call('', null));");
    expect(statuses()).toEqual(['pass']);
  });

  it('gives each folder its own classes where two folders use one name', () => {
    for (const [area, answer] of [['a', 1], ['b', 2]] as const) {
      write(`${area}/classes/Helper.cls`, `public class Helper {\n  public static Integer answer() {\n    return ${answer};\n  }\n}\n`);
      testCase(area, `Tst_${area}`, `System.assertEquals(${answer}, Helper.answer());`);
    }
    expect(statuses()).toEqual(['pass', 'pass']);
  });

  it('does not show a case the classes of another folder', () => {
    write('a/classes/SObjectType.cls', 'public class SObjectType {}\n');
    testCase('a', 'Tst_Declares', 'System.assert(true);');
    testCase('b', 'Tst_Native', 'System.assert(SObjectType.class == Schema.SObjectType.class);');
    expect(statuses()).toEqual(['pass', 'pass']);
  });

  it('reads a shared class once per run', () => {
    write('a/classes/Helper.cls', 'public class Helper {\n  public static Integer answer() {\n    return 1;\n  }\n}\n');
    testCase('a', 'Tst_First', 'System.assertEquals(1, Helper.answer());');
    testCase('a', 'Tst_Second', 'System.assertEquals(1, Helper.answer());');
    const [first, second] = listCases(undefined, dir);
    expect(checkCase(first!).status).toBe('pass');
    rmSync(join(dir, 'a', 'classes', 'Helper.cls'));
    write('a/classes/Helper.cls', 'not Apex');
    expect(checkCase(second!).status).toBe('pass');
  });
});
