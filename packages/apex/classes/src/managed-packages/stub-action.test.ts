import { describe, expect, it } from 'vitest';
import { connectedPorts } from '@napex/project';
import { createRuntime } from '@napex/apex-interpreter';
import { packageStub, builtInClasses } from '@napex/apex-classes';

describe('an action over a package class that has only signatures', () => {
  it('is found, and declares no outputs', () => {
    const acme = packageStub({ namespace: 'Acme', classes: [{ name: 'Hook', constructors: [], methods: [], properties: [], inner: [] }] });
    const r = createRuntime({ nativeClasses: [...builtInClasses, acme], ...connectedPorts() }).runAnonymous(`Invocable.Action.createCustomAction('apex', 'Acme__Hook').invoke();`);
    expect(r.notImplemented).toContain('Invocable.Action of the type apex over a method that returns nothing');
  });
});
