import { describe, expect, it } from 'vitest';
import { referenceTerms, type ScratchOrg } from '@napex/conformance';

const org = {
  rest: async (path: string) =>
    path.startsWith('/sobjects')
      ? { sobjects: [{ name: 'Sb_Event__e', keyPrefix: 'e01' }, { name: 'Sb_Event2__e', keyPrefix: 'e00' }, { name: 'Sb_Formula__c', keyPrefix: 'a0D' }, { name: 'Account', keyPrefix: '001' }] }
      : { records: [{ Domain: 'other-org-1-dev-ed.scratch.my.site.com' }] },
} as unknown as ScratchOrg;

describe('referenceTerms', () => {
  it('writes the key prefixes and the My Domain of an org as the reference org has them', async () => {
    const terms = await referenceTerms(org);
    const made = { debug: ['id a0DHF000004kJ2X2AU and a0DHF000004kJ2X', 'prefix a0D', 'e00 then e01xx0000000001AAA', 'https://other-org-1-dev-ed.scratch.my.salesforce.com', 'a0Dx'] };
    expect(terms.inReference(made).debug).toEqual(['id a03HF000004kJ2XYAU and a03HF000004kJ2X', 'prefix a03', 'e01 then e00xx0000000001AAA', 'https://demo-app-0000-dev-ed.scratch.my.salesforce.com', 'a0Dx']);
  });

  it('gives the checksum of a rewritten 18-character Id to its new characters', async () => {
    expect((await referenceTerms(org)).inReference('a0DHF000004kJ2X2AU')).toBe('a03HF000004kJ2XYAU');
  });

  it('knows a test class that asserts a prefix the org gave to something else', async () => {
    const terms = await referenceTerms(org);
    expect(terms.assertsPrefix("System.assertEquals('e00xx0000000001AAA', id);")).toBe(true);
    expect(terms.assertsPrefix("System.assertEquals('a05xx0000000001AAA', id);")).toBe(false);
  });
});
