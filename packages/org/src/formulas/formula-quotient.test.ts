import { describe, expect, it } from 'vitest';
import { orgRuntime } from '@napex/project/org-kit';

const outcome = (type: string, formula: string) => {
  const runtime = orgRuntime({ objects: [{ name: 'Account', keyPrefix: '001', fields: [{ name: 'Id', type: 'id' }, { name: 'Name', type: 'string' }] }] });
  runtime.loadClass(`@IsTest private class T { @IsTest static void t() { Formula.builder().withType(Account.class).withReturnType(FormulaEval.FormulaReturnType.${type}).withFormula('${formula}').build().evaluate(new Account()); } }`, 'T.cls');
  const result = runtime.runTests('T');
  const [method] = result.methods;
  if (!method) return JSON.stringify(result);
  return method!.notImplemented ?? method!.outcome;
};

describe('a whole number after a division that does not end (case formulaeval/033)', () => {
  it.each(['INTEGER', 'LONG'])('is not truncated to %s, which the double would settle', (type) => {
    expect(outcome(type, '1 / 3 * 3')).toContain(`a whole number after a division for the return type ${type}`);
  });

  it.each(['7 / 3', '6 / 2', 'ROUND(1 / 3 * 3, 0)'])('leaves %s alone', (formula) => {
    expect(outcome('INTEGER', formula)).toBe('Pass');
  });
});
