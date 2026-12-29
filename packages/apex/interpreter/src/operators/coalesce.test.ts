import { describe, expect, it } from 'vitest';
import { connectedPorts } from '@napex/project';
import { builtInClasses } from '@napex/apex-classes';
import { createRuntime } from '../index.ts';

const run = (code: string) => createRuntime({ nativeClasses: builtInClasses, ...connectedPorts() }).runAnonymous(code);

describe('?? over a field of a native class', () => {
  it('takes the field into the type of the chain', () => {
    const result = run(
      'Integer delay; AsyncOptions options = new AsyncOptions(); System.debug(delay ?? options?.MinimumQueueableDelayInMinutes ?? 7);',
    );
    expect(result).toMatchObject({ compileProblem: null, debug: [{ message: '7' }] });
  });
});
