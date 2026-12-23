import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { openProject, resolveProjectFlags } from '@napex/project';

function sfdx() {
  const dir = mkdtempSync(join(tmpdir(), 'napex-settings-'));
  writeFileSync(join(dir, 'sfdx-project.json'), JSON.stringify({ packageDirectories: [{ path: 'force-app' }], sourceApiVersion: '68.0' }));
  mkdirSync(join(dir, 'force-app'));
  return dir;
}

const ACCEPTS = ['--person-accounts', '--enhanced-email', '--contacts-to-multiple-accounts', '--product-schedules', '--multi-currency', '--locale', '--timezone', '--currency'];
const flagsOf = (...argv: string[]) => resolveProjectFlags({ argv, accepts: ACCEPTS, folder: sfdx(), env: { NAPEX_NO_RC: '1' } });

describe('org settings as flags', () => {
  it('has the default variant\'s value for every setting with no flags', () => {
    expect(openProject(sfdx()).schema.orgSettings!()).toEqual({ personAccounts: false, multiCurrency: false, enhancedEmail: true, contactsToMultipleAccounts: false, productSchedules: false });
  });

  it('changes a switchable setting', () => {
    const project = openProject(sfdx(), flagsOf('--enhanced-email=off', '--product-schedules'));
    expect(project.schema.orgSettings!()).toMatchObject({ enhancedEmail: false, productSchedules: true });
  });

  it('loads the person-accounts standard schema with --person-accounts', () => {
    const project = openProject(sfdx(), flagsOf('--person-accounts'));
    expect(project.schema.orgSettings!().personAccounts).toBe(true);
    expect(project.schema.sobject!('Account')!.fields.some((f) => f.name === 'IsPersonAccount')).toBe(true);
    expect(openProject(sfdx(), flagsOf('--contacts-to-multiple-accounts')).schema.sobject!('AccountContactRelation')).toBeDefined();
  });

  it('refuses a one-way setting that contradicts the variant, or that no variant has', () => {
    expect(() => openProject(sfdx(), flagsOf('--person-accounts', '--contacts-to-multiple-accounts'))).toThrow('no org variant');
    // A value no recording covers does not stop the project from opening: its saves are a Gap, naming it (cli/test/org-settings).
    expect(openProject(sfdx(), flagsOf('--multi-currency')).schema.orgSettings!().multiCurrency).toBe(true);
  });

  it('is a usage error naming the known settings for an unknown setting flag', () => {
    expect(() => flagsOf('--enhanced-emails=off')).toThrow(/unknown flag --enhanced-emails.*--person-accounts.*--enhanced-email/s);
    expect(() => flagsOf('--enhanced-email=maybe')).toThrow('--enhanced-email: on or off');
  });

  it('reads a setting flag from .napexrc', () => {
    const dir = sfdx();
    writeFileSync(join(dir, '.napexrc'), '--enhanced-email=off\n--person-accounts\n--locale da_DK\n');
    const flags = resolveProjectFlags({ argv: [], accepts: ACCEPTS, folder: dir, env: {}, home: dir, configHome: dir });
    expect(flags.settings).toEqual({ enhancedEmail: false, personAccounts: true });
    expect(flags.locale).toBe('da_DK');
  });

  it('sets the org\'s and running user\'s defaults', () => {
    const project = openProject(sfdx(), flagsOf('--locale', 'da_DK', '--timezone', 'Europe/Copenhagen', '--currency', 'DKK'));
    expect(project.user).toEqual({ locale: 'da_DK', timeZone: 'Europe/Copenhagen', currency: 'DKK' });
    expect(openProject(sfdx()).user).toBeUndefined();
  });
});
