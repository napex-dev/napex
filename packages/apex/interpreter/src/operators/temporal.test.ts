import { describe, expect, it } from 'vitest';
import { connectedPorts } from '@napex/project';
import { builtInClasses } from '@napex/apex-classes';
import { createRuntime } from '../index.ts';

const run = (code: string) => createRuntime({ nativeClasses: builtInClasses, ...connectedPorts() }).runAnonymous(code).notImplemented;

describe('Date, Datetime and Time operators', () => {
  it('does not guess what mixed kinds do', () => {
    expect(run(`Time a = Time.newInstance(1, 0, 0, 0); Datetime b = Datetime.newInstanceGmt(2024, 1, 1); System.debug(a < b);`)).not.toBeNull();
    expect(run(`Date a = Date.newInstance(2024, 1, 1); System.debug(a + 0.5);`)).not.toBeNull();
  });
});
