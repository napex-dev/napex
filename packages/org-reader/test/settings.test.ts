import { describe, expect, it } from 'vitest';
import { unreadSettings } from '@napex/mirror';
import { mirrorFromOrg, type Describe, type Rest } from '@napex/org-reader';

const ns = 'xmlns="http://soap.sforce.com/2006/04/metadata"';

const accountDescribe = (...extra: string[]): Describe => ({
  name: 'Account',
  label: 'Account',
  keyPrefix: '001',
  custom: false,
  queryable: true,
  fields: [{ name: 'Id', label: 'Id', type: 'id' }, ...extra.map((name) => ({ name, label: name, type: 'boolean' }))],
});

const accountXml = (on: boolean) => `<AccountSettings ${ns}><enableRelateContactToMultipleAccounts>${on}</enableRelateContactToMultipleAccounts></AccountSettings>`;
const emailXml = (on: boolean) => `<EmailAdministrationSettings ${ns}><enableEnhancedEmailEnabled>${on}</enableEnhancedEmailEnabled></EmailAdministrationSettings>`;
const productXml = (quantity: boolean, revenue: boolean) => `<ProductSettings ${ns}><enableQuantitySchedule>${quantity}</enableQuantitySchedule><enableRevenueSchedule>${revenue}</enableRevenueSchedule></ProductSettings>`;

/** A fake org that describes the given objects and has nothing else. */
function fakeOrg(describes: Describe[]): Rest {
  return async (path, body) => {
    if (path === '/sobjects') return { sobjects: describes.map((d) => ({ name: d.name })) };
    if (path === '/composite/batch') {
      const reqs = (body as { batchRequests: { url: string }[] }).batchRequests;
      return { results: reqs.map((r) => ({ statusCode: 200, result: describes.find((d) => d.name === r.url.split('/')[2]) })) };
    }
    if (path === '/chatter/users/me') return { id: '005000000000001AAA' };
    if (path === '/tooling/completions?type=apex') return { publicDeclarations: { System: { String: {} } } };
    if (path.startsWith('/tooling/query?q=') && decodeURIComponent(path).includes('FROM EntityParticle')) {
      // The org lists every field, so the describe is whole.
      const records = describes.flatMap((d) => d.fields.map((f) => ({ EntityDefinition: { QualifiedApiName: d.name }, QualifiedApiName: f.name, Label: f.label, DataType: f.type, IsCreatable: false, IsUpdatable: false })));
      return { done: true, records };
    }
    if (path.startsWith('/tooling/query?q=') || path.startsWith('/query?q=')) return { done: true, records: [] };
    throw new Error(`unexpected ${path}`);
  };
}

describe('org settings from a connected org', () => {
  it('reads the settings metadata, proves two from the describe, and leaves the rest unread', async () => {
    const m = await mirrorFromOrg('dev', '68.0', fakeOrg([accountDescribe('IsPersonAccount')]), {
      settingsFiles: async () => ({ EmailAdministration: emailXml(true), Account: accountXml(false) }),
    });
    expect(m.settings).toEqual({ personAccounts: true, multiCurrency: false, enhancedEmail: true, contactsToMultipleAccounts: false, productSchedules: undefined });
  });

  it('takes product schedules as on when either schedule is, and off when both are', async () => {
    const read = async (q: boolean, r: boolean) => (await mirrorFromOrg('dev', '68.0', fakeOrg([accountDescribe()]), { settingsFiles: async () => ({ Product: productXml(q, r) }) })).settings!.productSchedules;
    expect(await read(false, true)).toBe(true);
    expect(await read(false, false)).toBe(false);
  });

  it('leaves every read setting unread when the metadata cannot be read, proves the describe ones anyway, and stays complete', async () => {
    const m = await mirrorFromOrg('dev', '68.0', fakeOrg([accountDescribe('CurrencyIsoCode')]), {
      settingsFiles: async () => {
        throw new Error('no access');
      },
    });
    expect(m.settings).toEqual({ ...unreadSettings(), personAccounts: false, multiCurrency: true });
    expect(m.skipped).toContain('org settings: no access');
    expect(m.complete).toBe(true);
  });
});
