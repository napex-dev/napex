import { describe, expect, it } from 'vitest';
import { buildConformanceOrg, groupedByElement, type BuildOptions, type Sf, type SfAnswer } from '@napex/conformance';

const ok = (result: unknown): SfAnswer => ({ status: 0, result });
const failed = (message: string): SfAnswer => ({ status: 1, message });

function hub(answers: Partial<Record<string, SfAnswer | (() => SfAnswer)>> = {}) {
  const ran: string[] = [];
  const defaults: Record<string, SfAnswer> = {
    'org display -o pool1 ': failed('No authorization information found for pool1.'),
    'org display -o pool1-next ': failed('No authorization information found for pool1-next.'),
    'org list limits -o Hub': ok([{ name: 'ActiveScratchOrgs', max: 40, remaining: 34 }, { name: 'DailyScratchOrgs', max: 80, remaining: 79 }]),
    'data query': ok({ records: [] }),
  };
  const sf: Sf = async (args) => {
    const command = args.join(' ');
    ran.push(command);
    const match = (table: typeof answers) => Object.keys(table).find((prefix) => `${command} `.startsWith(prefix));
    const own = match(answers);
    if (!own && command.startsWith('org display') && ran.some((c) => /^org (create|resume) scratch/.test(c))) return ok({ username: 'test-new@example.com', status: 'Active' });
    const answer = own ? answers[own]! : (defaults[match(defaults) ?? ''] ?? ok({ username: 'test-new@example.com' }));
    return typeof answer === 'function' ? answer() : answer;
  };
  return { sf, ran };
}

const options: BuildOptions = { alias: 'pool1', devHub: 'Hub', days: 30, replace: false };
const scratch = async () => undefined;
const build = (sf: Sf, extra: Partial<BuildOptions> = {}, guard: (alias: string) => Promise<unknown> = scratch) => buildConformanceOrg({ ...options, ...extra }, sf, { guard, log: () => {} });
const creations = (ran: string[]) => ran.filter((c) => c.startsWith('org create scratch') || c.startsWith('org resume scratch'));

describe('buildConformanceOrg', () => {
  it('creates an org and sets it up', async () => {
    const { sf, ran } = hub();
    await build(sf);
    expect(creations(ran)).toHaveLength(1);
    expect(ran.filter((c) => c.startsWith('project deploy start -o pool1')).length).toBeGreaterThan(1);
    expect(ran.some((c) => c.startsWith('package install -o pool1'))).toBe(true);
    expect(ran.some((c) => c.startsWith('org assign permset -o pool1 -n Sb_Conformance '))).toBe(true);
  });

  it('says which step failed', async () => {
    const { sf } = hub({ 'package install': failed('the package is gone') });
    await expect(build(sf)).rejects.toThrow('step "install Async Lib" failed: the package is gone');
  });

  it('names the file and problem of a deploy that fails', async () => {
    const { sf } = hub({ 'project deploy start': { status: 1, message: 'Deploy failed.', result: { details: { componentFailures: [{ fullName: 'Sb_X', problem: 'no such column' }] } } } });
    await expect(build(sf)).rejects.toThrow(/step "deploy [^"]+" failed: Sb_X: no such column/);
  });

  it('builds on the org the alias already names, without creating one', async () => {
    const { sf, ran } = hub({ 'org display -o pool1 ': ok({ username: 'test-old@example.com', status: 'Active' }) });
    await build(sf);
    expect(creations(ran)).toEqual([]);
  });

  it('resumes an org the Dev Hub already made for this alias instead of making another', async () => {
    const { sf, ran } = hub({ 'data query': ok({ records: [{ Id: '2SR8', Status: 'Active', Description: 'napex conformance another' }, { Id: '2SR1', Status: 'Creating', Description: 'napex conformance pool1' }] }) });
    await build(sf);
    expect(creations(ran)).toEqual([expect.stringContaining('org resume scratch -i 2SR1')]);
  });

  it('says whether an org was made when the creation fails', async () => {
    let queries = 0;
    const { sf } = hub({ 'org create scratch': failed('timed out'), 'data query': () => ok({ records: queries++ ? [{ Id: '2SR9', Status: 'Creating', Description: 'napex conformance pool1' }] : [] }) });
    await expect(build(sf)).rejects.toThrow(/step "create the org" failed: timed out. The Dev Hub lists it as 2SR9 \(Creating\)/);
  });

  it('names the step only a person can do when the Dev Hub is not authorized', async () => {
    const { sf } = hub({ 'org list limits': failed('No authorization information found for Hub.') });
    await expect(build(sf)).rejects.toThrow('a person authorizes it once: sf org login web --set-default-dev-hub --alias Hub');
  });

  it('refuses a Dev Hub with no scratch org left', async () => {
    const { sf, ran } = hub({ 'org list limits': ok([{ name: 'ActiveScratchOrgs', max: 40, remaining: 0 }, { name: 'DailyScratchOrgs', max: 80, remaining: 79 }]) });
    await expect(build(sf)).rejects.toThrow('step "check the Dev Hub" failed: Hub has no ActiveScratchOrgs left (0 of 40)');
    expect(creations(ran)).toEqual([]);
  });

  it('deploys nothing to an org that is not a scratch org', async () => {
    const { sf, ran } = hub({ 'org display -o pool1 ': ok({ username: 'admin@example.com', status: undefined }) });
    const refuse = async () => {
      throw new Error('refusing to record: pool1 is not a scratch org');
    };
    await expect(build(sf, {}, refuse)).rejects.toThrow('step "check that it is a scratch org" failed: refusing to record: pool1 is not a scratch org');
    expect(ran.filter((c) => /deploy|install|assign/.test(c))).toEqual([]);
  });

  it('replaces an org under a second alias and moves the alias only when the build is through', async () => {
    const { sf, ran } = hub({ 'org display -o pool1 ': ok({ username: 'test-old@example.com', status: 'Expired' }) });
    await build(sf, { replace: true });
    expect(ran.find((c) => c.startsWith('org create scratch'))).toContain('-a pool1-next');
    expect(ran.at(-1)).toContain('alias set pool1=test-new@example.com');
  });
});

describe('groupedByElement', () => {
  it('puts the elements of a permission set that several branches appended to side by side, as a deploy demands', () => {
    const xml = '<PermissionSet>\n    <objectPermissions>\n        <object>A</object>\n    </objectPermissions>\n    <label>L</label>\n    <objectPermissions>\n        <object>B</object>\n    </objectPermissions>\n</PermissionSet>\n';
    expect(groupedByElement(xml)).toBe('<PermissionSet>\n    <label>L</label>\n    <objectPermissions>\n        <object>A</object>\n    </objectPermissions>\n    <objectPermissions>\n        <object>B</object>\n    </objectPermissions>\n</PermissionSet>\n');
  });
});
