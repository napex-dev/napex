import { describe, expect, it } from 'vitest';
import { connectedPorts } from '@napex/project';
import { builtInClasses } from '@napex/apex-classes';
import { createRuntime } from '../index.ts';

const run = (code: string) => createRuntime({ nativeClasses: builtInClasses, ...connectedPorts() }).runAnonymous(code);

describe('Date, Datetime and Time operators', () => {
  it('does not compare a Time with a Datetime, as the org does not', () => {
    expect(run(`Time a = Time.newInstance(1, 0, 0, 0); Datetime b = Datetime.newInstanceGmt(2024, 1, 1); System.debug(a < b);`).compileProblem).toContain('Comparison arguments must be compatible types: Time, Datetime');
  });
});
