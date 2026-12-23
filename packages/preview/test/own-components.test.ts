// The base components nobody publishes that the preview brings itself: served as modules, and what the record picker offers.

import { describe, expect, it } from 'vitest';
// @ts-expect-error a browser module, without types
import { iconOf, optionsOf } from '../src/client/lightning/recordPicker/options.js';
import { moduleServer } from '../src/modules.ts';

describe('the preview’s own base components', () => {
  const modules = moduleServer({ components: () => new Map(), facts: () => ({}) as never, cacheDir: '', broken: () => {} });
  const code = (path: string) => modules.serve(new URL(`http://x${path}`))?.code ?? '';
  const imports = (of: string) => [...of.matchAll(/(?:from|import)\s*["']([^"']+)["']/g)].map((m) => m[1]!);

  it('are what lightning/<name> imports, not a box or a Gap', async () => {
    await modules.ready;
    for (const name of ['quickActionPanel', 'recordPicker']) {
      expect(modules.isStandIn(`lightning/${name}`)).toBe(false);
      const served = code(`/m/o/${name}/${name}.js`);
      expect(served).toContain('registerComponent');
      expect(imports(served).filter((url) => !url.startsWith('/'))).toEqual([]);
      expect(imports(served)).toContain(`/m/o/${name}/${name}.html`);
    }
    expect(imports(code('/m/o/recordPicker/recordPicker.html'))).toContainEqual(expect.stringContaining('/m/l/groupedCombobox/'));
    expect(imports(code('/m/o/recordPicker/recordPicker.js'))).toContain('/m/o/recordPicker/requests.js');
  });
});

describe('the record picker’s options', () => {
  it('mark what the term matches, in both fields', () => {
    expect(optionsOf([{ id: 'a', primary: 'Alder warehouse', additional: 'Northwick' }], 'WAR', 'Warehouse__c')).toEqual([
      { type: 'option-card', text: [{ text: 'Alder ' }, { text: 'war', highlight: true }, { text: 'ehouse' }], subText: 'Northwick', iconName: 'standard:record', iconSize: 'small', value: 'a' },
    ]);
    expect(optionsOf([{ id: 'a', primary: 'Alder warehouse' }], '', 'Warehouse__c')[0]).toMatchObject({ text: 'Alder warehouse' });
  });

  it('say so when nothing matches, with no value to choose', () => {
    expect(optionsOf([], 'zz', 'Warehouse__c')).toEqual([{ type: 'option-inline', text: 'No matching records', value: '' }]);
    expect([iconOf('Account'), iconOf('Warehouse__c')]).toEqual(['standard:account', 'standard:record']);
  });
});
