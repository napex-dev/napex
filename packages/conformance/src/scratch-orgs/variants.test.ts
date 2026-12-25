import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { openStandardSchema, unreadSettings, type OrgSettings } from '@napex/schema';
import { CONFORMANCE_API_VERSION, VARIANTS_DIR, checkCase, listCases, parseCaseHeader, prepareOrg, switchXml, unswitchOrg, variantNames, variantSettings, type OrgIo, type Switch } from '@napex/conformance';

const DEFAULTS: OrgSettings = { personAccounts: false, multiCurrency: false, enhancedEmail: true, contactsToMultipleAccounts: false, productSchedules: false, leadConvertRequiresValidation: true };

function fixture() {
  const root = mkdtempSync(join(tmpdir(), 'variants-test-'));
  const variants = join(root, 'variants');
  mkdirSync(variants);
  const def = (name: string, settings: object) => writeFileSync(join(variants, `${name}.scratch-def.json`), JSON.stringify({ napexSettings: { ...DEFAULTS, ...settings } }));
  def('default', {});
  def('tiny', { contactsToMultipleAccounts: true });
  return { variants };
}

describe('the case header', () => {
  it('names the variant', () => {
    expect(parseCaseHeader('// variant: person-accounts\nSystem.debug(1);').variant).toBe('person-accounts');
  });

  it('is the default variant without a header', () => {
    expect(parseCaseHeader("System.debug('x');")).toEqual({ variant: 'default', switched: [] });
  });

  it('names switched settings, true unless given a value', () => {
    expect(parseCaseHeader('// switch: productSchedules, enhancedEmail=false\nSystem.debug(1);').switched).toEqual([
      { setting: 'productSchedules', value: true },
      { setting: 'enhancedEmail', value: false },
    ]);
  });

  it('refuses a one-way setting as a switch', () => {
    expect(() => parseCaseHeader('// switch: personAccounts\n')).toThrow(/personAccounts is not a setting a case can switch/);
  });

  it('refuses Contacts to Multiple Accounts as a switch: a Metadata API enable leaves the org without the object, so it is a variant enabled in Setup', () => {
    expect(() => parseCaseHeader('// switch: contactsToMultipleAccounts\n')).toThrow(/contactsToMultipleAccounts is not a setting a case can switch/);
    expect(variantSettings('multi-account-contacts').contactsToMultipleAccounts).toBe(true);
    const schema = openStandardSchema(CONFORMANCE_API_VERSION, 'multi-account-contacts');
    expect(schema.orgSettings().contactsToMultipleAccounts).toBe(true);
    expect(schema.sobject('AccountContactRelation')?.fields.map((f) => f.name)).toEqual(expect.arrayContaining(['AccountId', 'ContactId', 'IsDirect', 'IsActive']));
    expect(openStandardSchema(CONFORMANCE_API_VERSION, 'default').sobject('AccountContactRelation')).toBeUndefined();
  });

  it('is read from the case files: every case names a variant that is written down, and the Enhanced Email probes switch it', () => {
    const cases = listCases();
    expect(cases.length).toBeGreaterThan(100);
    expect(cases.every((c) => variantNames().includes(c.variant))).toBe(true);
    const switched = Object.fromEntries(cases.filter((c) => c.switched.length).map((c) => [c.id, c.switched]));
    expect(switched['order/005-plan-probe-enhanced-email-on.apex']).toEqual([{ setting: 'enhancedEmail', value: true }]);
    expect(switched['order/006-plan-probe-enhanced-email-off.apex']).toEqual([{ setting: 'enhancedEmail', value: false }]);
  });
});

describe('the default variant', () => {
  it('is written down by a scratch-def that the default standard schema agrees with', () => {
    const settings = variantSettings('default');
    expect(settings).toEqual(DEFAULTS);
    expect(openStandardSchema(CONFORMANCE_API_VERSION).orgSettings()).toEqual(settings);
    expect(VARIANTS_DIR).toMatch(/org[\\/]variants$/);
  });
});

describe('the recorder', () => {
  const io = (actual: OrgSettings) => {
    const log: string[] = [];
    let current = actual;
    const out: OrgIo = {
      readSettings: () => current,
      deploySwitch: (_org, switched: Switch[]) => {
        log.push(`deploy ${switched.map((s) => `${s.setting}=${s.value}`).join(',')}`);
        for (const s of switched) current = { ...current, [s.setting]: s.value };
      },
    };
    return { out, log };
  };

  it('records in an org whose settings match the variant', async () => {
    const { variants } = fixture();
    const { out, log } = io(DEFAULTS);
    await prepareOrg({ variant: 'default', switched: [] }, 'org', out, variants);
    expect(log).toEqual([]);
  });

  it('refuses an org whose settings do not match the variant, naming them', async () => {
    const { variants } = fixture();
    const { out, log } = io({ ...DEFAULTS, personAccounts: true });
    await expect(prepareOrg({ variant: 'default', switched: [] }, 'org', out, variants)).rejects.toThrow(/variant "default".*personAccounts: the case needs off, the org has on/);
    expect(log).toEqual([]);
  });

  it('refuses an org whose settings are unread', async () => {
    const { variants } = fixture();
    const { out } = io(unreadSettings());
    await expect(prepareOrg({ variant: 'default', switched: [] }, 'org', out, variants)).rejects.toThrow(/the org has unread/);
  });

  it('deploys switched settings before the case runs, and not when the rest mismatches', async () => {
    const { variants } = fixture();
    const header = { variant: 'default', switched: [{ setting: 'productSchedules' as const, value: true }] };
    const ok = io(DEFAULTS);
    await prepareOrg(header, 'org', ok.out, variants);
    expect(ok.log).toEqual(['deploy productSchedules=true']);
    const wrong = io({ ...DEFAULTS, multiCurrency: true });
    await expect(prepareOrg(header, 'org', wrong.out, variants)).rejects.toThrow(/multiCurrency/);
    expect(wrong.log).toEqual([]);
  });

  it('refuses when a deploy did not switch the setting', async () => {
    const { variants } = fixture();
    const stuck: OrgIo = { readSettings: () => DEFAULTS, deploySwitch: () => {} };
    await expect(prepareOrg({ variant: 'default', switched: [{ setting: 'productSchedules', value: true }] }, 'org', stuck, variants)).rejects.toThrow(/productSchedules: the case needs on, the org has off/);
  });

  it('writes the Settings metadata that switches a setting', () => {
    expect(switchXml({ setting: 'productSchedules', value: true })).toEqual({
      type: 'Product',
      xml: expect.stringContaining('<enableQuantitySchedule>true</enableQuantitySchedule>'),
    });
    expect(switchXml({ setting: 'enhancedEmail', value: false }).type).toBe('EmailAdministration');
  });
});

describe('a case of a variant', () => {
  const scriptCase = (variant: string, apex: string, debug: string[]) => {
    const root = mkdtempSync(join(tmpdir(), 'variant-case-'));
    const path = join(root, '001-variant.apex');
    writeFileSync(path, `// variant: ${variant}\n${apex}\n`);
    const expectedPath = join(root, '001-variant.expected.json');
    writeFileSync(expectedPath, JSON.stringify({ apiVersion: '68.0', compiled: true, compileProblem: null, debug: debug.map((message, i) => ({ line: i + 2, level: 'DEBUG', message })), exception: null }));
    return { kind: 'script' as const, id: '001-variant.apex', path, expectedPath, switched: [], variant };
  };

  it('runs against the standard schema of its variant: the person-accounts variant has the Person Account record type, the default does not', () => {
    const apex = "System.debug([SELECT COUNT() FROM RecordType WHERE SobjectType = 'Account' AND DeveloperName = 'PersonAccount']);";
    expect(checkCase(scriptCase('person-accounts', apex, ['1'])).status).toBe('pass');
    expect(checkCase(scriptCase('default', apex, ['1'])).status).toBe('fail');
  });

  it('runs against the standard schema of its variant: the multi-account-contacts variant has AccountContactRelation, the default does not', () => {
    const apex = 'System.debug(Schema.getGlobalDescribe().containsKey(\'accountcontactrelation\'));';
    expect(checkCase(scriptCase('multi-account-contacts', apex, ['true'])).status).toBe('pass');
    expect(checkCase(scriptCase('default', apex, ['true'])).status).toBe('fail');
  });

  it('has the standard schema settings of its variant: every scratch-def agrees with the standard schema it reads', () => {
    for (const name of variantNames()) expect(openStandardSchema(CONFORMANCE_API_VERSION, name).orgSettings()).toEqual(variantSettings(name));
  });
});

describe('unswitchOrg', () => {
  it("gives a switched setting its variant's value again, for the next run to take the org", async () => {
    const { variants } = fixture();
    const deployed: Switch[][] = [];
    const io: OrgIo = { readSettings: () => DEFAULTS, deploySwitch: (_org, switched) => void deployed.push(switched) };
    await unswitchOrg({ variant: 'default', switched: [] }, 'org', io, variants);
    await unswitchOrg({ variant: 'default', switched: [{ setting: 'enhancedEmail', value: false }] }, 'org', io, variants);
    expect(deployed).toEqual([[{ setting: 'enhancedEmail', value: true }]]);
  });
});
