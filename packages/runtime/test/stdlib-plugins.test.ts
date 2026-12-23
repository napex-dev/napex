import { describe, expect, it } from 'vitest';
import * as library from '@napex/stdlib';
import { stdlib } from '@napex/stdlib';

// A plugin left out of one of the two lists is not registered, and its classes show up as "not implemented: type X".
describe('stdlib plugin lists', () => {
  const exported = Object.entries(library).filter(([name]) => name.endsWith('Plugin'));

  it('lists every exported plugin in the stdlib array', () => {
    const missing = exported.filter(([, plugin]) => !stdlib.includes(plugin as never)).map(([name]) => name);
    expect(missing).toEqual([]);
  });

  it('exports every plugin of the stdlib array', () => {
    const names = new Set(exported.map(([, plugin]) => plugin));
    const unexported = stdlib.filter((plugin) => !names.has(plugin)).map((plugin) => plugin.name);
    expect(unexported).toEqual([]);
  });
});
