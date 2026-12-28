import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { openSession } from '../testing/session.ts';

const dir = mkdtempSync(join(tmpdir(), 'napex-dataweave-'));
const put = (path: string, body: string) => {
  mkdirSync(join(dir, path, '..'), { recursive: true });
  writeFileSync(join(dir, path), body);
};
put('sfdx-project.json', JSON.stringify({ packageDirectories: [{ path: 'force-app', default: true }], sourceApiVersion: '66.0' }));
put('force-app/dw/hello.dwl', '%dw 2.0\n---\n"hi"\n');
put(
  'force-app/classes/Greet.cls',
  `public class Greet {
  public static String run() { return new DataWeaveScriptResource.hello().execute(new Map<String, Object>()).getValueAsString(); }
  public static String dynamic() { return DataWeave.Script.createScript('hello').toString(); }
}`,
);
put(
  'force-app/classes/GreetTest.cls',
  `@IsTest private class GreetTest {
  @IsTest static void runs() { Greet.run(); }
  @IsTest static void loads() { Greet.dynamic(); }
  @IsTest static void names() { Assert.areEqual('hello', new DataWeaveScriptResource.hello().toString()); }
}`,
);

describe('a project with DataWeave scripts', () => {
  it('stops only the tests that run one, with a gap that names DataWeave', () => {
    const session = openSession({ folder: dir }).run('GreetTest');
    expect(Object.fromEntries(session.methods.map((m) => [m.name, m.notImplemented ?? m.outcome]))).toEqual({
      runs: expect.stringContaining('DataWeave.Script.execute'),
      loads: expect.stringContaining('DataWeave.Script.createScript'),
      names: 'Pass',
    });
  });
});
