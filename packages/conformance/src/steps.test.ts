import { describe, expect, it } from 'vitest';
import { nowMs } from '@napex/apex-model';
import { connectedPorts } from '@napex/project';
import { createRuntime } from '@napex/apex-interpreter';
import { builtInClasses } from '@napex/apex-classes';
import { runSteps, stepsOf, waitsOf } from '@napex/conformance';

const id = { name: 'Id', type: 'id' as const };
const widget = { name: 'Widget__c', keyPrefix: 'a00', fields: [id, { name: 'Name', type: 'string' as const, createable: true, nillable: true, nameField: true }] };
const run = (source: string) => runSteps(createRuntime({ nativeClasses: builtInClasses, ...connectedPorts(), orgTypes: { sobject: (name: string) => (name.toLowerCase() === 'widget__c' ? widget : undefined), sobjects: () => [widget], orgSettings: () => ({}) } as never }), source, 'x.apex');

describe('a script case of several transactions', () => {
  it('splits at the marker lines and keeps each script at its lines of the file', () => {
    expect(stepsOf('a\n// next transaction\nb')).toEqual(['a', '\n\nb']);
  });

  it('reads how long each transaction waits, and moves the clock by it', () => {
    const source = `Datetime before = System.now();\n// next transaction after 90 seconds\nSystem.debug(1);`;
    expect(waitsOf(source)).toEqual([0, 90]);
    expect(stepsOf(source)).toHaveLength(2);
    const start = nowMs();
    run(source);
    expect(nowMs() - start).toBeGreaterThanOrEqual(90_000);
  });

  it('commits each transaction before the next', () => {
    const r = run(`insert new Widget__c(Name = 'a');\n// next transaction\nSystem.debug([SELECT COUNT() FROM Widget__c]);`);
    expect(r.debug.map((d) => [d.line, d.message])).toEqual([[3, '1']]);
  });

  it('keeps nothing of a transaction that throws, records it and goes on', () => {
    const r = run(`insert new Widget__c(Name = 'a');\nInteger zero = 1 / 0;\n// next transaction\nSystem.debug([SELECT COUNT() FROM Widget__c]);`);
    expect(r.debug.map((d) => [d.level, d.message])).toEqual([['EXCEPTION', 'System.MathException: Divide by 0'], ['DEBUG', '0']]);
  });
});
