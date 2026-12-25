// Records the probe component in a pool org: deploys it, opens it headless in a browser and writes what it reports, per locale.
import { execFileSync } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { chromium, type Page } from '@playwright/test';
import { tmpdir } from 'node:os';
import { compactJson } from './compact-json.ts';
import { withMachineLock } from '../local/machine-lock.ts';
import { driveProbe, readReport } from './probe-drive.ts';
import { openScratchOrg } from '../scratch-orgs/scratch-org.ts';
import { restingUser } from './recording-user.ts';

const ORG_DIR = join(import.meta.dirname, '../../org');
const OUT = join(import.meta.dirname, '../../cases/browser');
const LOCALES = ['en_US', 'da', 'da_DK', 'de_DE', 'en_GB', 'fr_FR', 'no_NO', 'nl_NL', 'sv_SE'];
const PARTS = ['main/default/lwc/sbProbe', 'main/default/lwc/sbProbeI18n', 'main/default/classes/Sb_Probe.cls', 'main/default/classes/Sb_ProbeArg.cls', 'main/default/classes/Sb_ProbeFixed.cls', 'main/default/classes/Sb_ProbePlain.cls', 'main/default/classes/Sb_ProbeStarted.cls', 'main/default/classes/Sb_ProbeBuilt.cls', 'main/default/classes/Sb_ProbeFields.cls', 'main/default/layouts/Sb_UiData__c-Sb_UiData Probe.layout-meta.xml'];

interface SfResult {
  url: string;
  records: { [field: string]: string }[];
  username: string;
  [key: string]: unknown;
}

function sfCli(...args: string[]): SfResult {
  try {
    return JSON.parse(execFileSync('sf', [...args, '--json'], { cwd: ORG_DIR, encoding: 'utf8', maxBuffer: 1 << 26, stdio: ['ignore', 'pipe', 'pipe'] })).result;
  } catch (err) {
    throw new Error(`sf ${args[0]} ${args[1]} failed: ${String((err as { stdout?: string }).stdout).slice(0, 3000)}`);
  }
}

export async function recordProbe(alias: string, { open = openScratchOrg, sf = sfCli }: { open?: (alias: string) => Promise<unknown>; sf?: (...args: string[]) => SfResult } = {}): Promise<void> {
  if (!alias.startsWith('sandbar-conformance-')) throw new Error('the probe runs only in a conformance scratch org');
  await open(alias);

  const { id: orgId, username } = sf('org', 'display', '-o', alias);
  const user = `Username='${username}'`;

  await withMachineLock(`record-${orgId}`, async () => {
    sf('project', 'deploy', 'start', '-o', alias, '--ignore-conflicts', ...PARTS.flatMap((part) => ['-d', part]));
    const setLocale = (locale: string) => sf('data', 'update', 'record', '-o', alias, '-s', 'User', '-w', user, '-v', `LocaleSidKey=${locale} TimeZoneSidKey=${restingUser().timeZone}`);
    const browser = await chromium.launch();
    try {
      mkdirSync(OUT, { recursive: true });
      const save = (name: string, value: unknown) => writeFileSync(join(OUT, `${name}.expected.json`), `${compactJson(value)}\n`);
      const opened = async <T>(component: string, work: (page: Page) => Promise<T>): Promise<T> => {
        const context = await browser.newContext({ locale: 'en-US', timezoneId: 'GMT' });
        const page = await context.newPage();
        const { url } = sf('org', 'open', '-o', alias, '--url-only', '--path', `lightning/cmp/c__${component}`);
        try {
          await page.goto(url);
          return await work(page);
        } catch (err) {
          await page.screenshot({ path: join(process.env.PROBE_SHOTS ?? tmpdir(), `${component}-failed.png`) });
          throw new Error(`${component} stopped: ${String((err as Error).message).replace(/https?:\/\/\S+/g, '<url>')}`);
        } finally {
          await context.close();
        }
      };
      const i18n: { [locale: string]: unknown } = {};
      for (const locale of LOCALES) {
        setLocale(locale);
        i18n[locale] = await opened('sbProbeI18n', readReport);
      }
      save('i18n', i18n);
      setLocale(restingUser().locale);
      save('probe', await opened('sbProbe', driveProbe));
    } finally {
      await browser.close();
      setLocale(restingUser().locale);
    }
  });
}

if (import.meta.main) await recordProbe(process.argv[2] ?? 'sandbar-conformance-pool4');
