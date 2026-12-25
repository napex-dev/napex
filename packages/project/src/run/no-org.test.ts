import { describe, expect, it } from 'vitest';
import { openProject } from '../open/index.ts';
import { projectFolder } from '../../test/project-folder.ts';
import { assembleRun, runScript } from './index.ts';

const CLASSES = 'force-app/main/default/classes';

describe('without an org', () => {
  it('an anonymous script reads a field that a class reads, one the building user could not see', () => {
    const dir = projectFolder({ [`${CLASSES}/Reader.cls`]: 'public class Reader { public static Object name(Account a) { return a.CompareName; } }' });
    const script = "Account a = new Account(Name = 'x');\nSystem.debug(a.CompareName);\nSystem.debug(Reader.name(a));";
    const result = runScript(assembleRun(openProject(dir)), script, 'script.apex', () => {});
    expect(result).toMatchObject({ compiled: true, exception: null });
  });
});
