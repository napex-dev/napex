import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { CASES_DIR, scratchSchema } from '@napex/conformance';

// What a case runs against is the standard schema of its variant, the org's source, and the org data that is the scratch org's alone (packages/conformance/org-data/).

const run = (variant: string, settings = {}) => scratchSchema(variant, CASES_DIR, settings);

describe('the schema of a case', () => {
  it('is not a mirror: the package holds no mirror.json', () => {
    const root = fileURLToPath(new URL('..', import.meta.url));
    expect(['mirror', 'mirror-variants', 'org-data'].flatMap((d) => (existsSync(join(root, d, 'mirror.json')) ? [d] : []))).toEqual([]);
    expect(existsSync(join(root, 'mirror'))).toBe(false);
  });

  it('has the standard Pricebook2 as a setup record, which the product cases read (Test.getStandardPricebookId fails in anonymous Apex)', () => {
    const rows = run('default').setup.filter((r) => r.sobject === 'Pricebook2');
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.some((r) => r.fields.some((f) => f.name === 'IsStandard' && f.value?.v === true))).toBe(true);
  });

  it('has OpportunityLineItemSchedule, which the standard schema lacks because its org has product schedules off', () => {
    expect(run('default', { productSchedules: true }).org.sobject?.('OpportunityLineItemSchedule')?.fields.map((f) => f.name)).toContain('ScheduleDate');
  });

  it('has the custom objects of the org, with their key prefixes and the validation rules of the org source', () => {
    const { org } = run('default');
    const parent = org.sobject?.('Sb_Parent__c');
    expect(parent?.keyPrefix).toBeTruthy();
    expect(org.sobjectByKeyPrefix?.(parent!.keyPrefix!)?.name).toBe('Sb_Parent__c');
    expect(org.sobject?.('Sb_Rule__c')?.validationRules?.map((r) => r.name)).toContain('Needs_Rate');
  });

  it('has the Person Account record type rows only under the person-accounts variant', () => {
    const names = (variant: string) => run(variant).setup.filter((r) => r.sobject === 'RecordType').flatMap((r) => r.fields.filter((f) => f.name === 'DeveloperName').map((f) => f.value?.v));
    expect(names('person-accounts')).toEqual(expect.arrayContaining(['Business_Account', 'PersonAccount']));
    expect(names('default')).not.toContain('PersonAccount');
  });
});
