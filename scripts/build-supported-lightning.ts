import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { init, parse } from 'es-module-lexer';
import { clientDir, packageDir } from '../packages/lightning/preview/src/modules/index.ts';

const OUT = new URL('../website/src/data/supported-lightning.json', import.meta.url);
const NOT_FOR_COMPONENTS = /^(unstable_|configProvider$|datatableKeyboardMixins$|formElement$|notificationsLibrary$|omnistudioPubsub$|overlayLibrary$)/;
const OPENED_FROM_CODE = ['alert', 'confirm', 'modal', 'prompt', 'toast'];
const NOT_IN_THE_STUBS = ['actions', 'logger', 'mediaUtils', 'mobileCapabilities'];
const HELPER = /^gql$|EventName$/;

function stubsOf(): Map<string, string[]> {
  const folder = mkdtempSync(join(tmpdir(), 'napex-stubs-'));
  try {
    execFileSync('npm', ['pack', '@salesforce/sfdx-lwc-jest', '--silent', '--pack-destination', folder], { cwd: folder });
    execFileSync('tar', ['xzf', readdirSync(folder)[0]!], { cwd: folder });
    const stubs = join(folder, 'package/src/lightning-stubs');
    const exportsOf = (name: string) => [...readFileSync(join(stubs, name, `${name}.js`), 'utf8').matchAll(/^export (?:const|class|function|async function) (\w+)/gm)].map(([, exported]) => exported!);
    return new Map(readdirSync(stubs).filter((name) => !NOT_FOR_COMPONENTS.test(name)).map((name) => [name, exportsOf(name)]));
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}

await init;
const published = join(packageDir('lightning-base-components')!, 'src/lightning');
const SOURCES = { napex: [join(clientDir, 'lightning')], salesforce: [join(clientDir, '../recipes'), published] };
const fileOf = (name: string) => {
  for (const [by, folders] of Object.entries(SOURCES))
    for (const folder of folders)
      for (const file of [join(folder, `${name}.js`), join(folder, name, `${name}.js`)]) if (existsSync(file)) return { by, file };
  return undefined;
};
const answered = new Set(
  [new URL('../packages/lightning/data/src/adapters.ts', import.meta.url), join(clientDir, 'adapters.js')].flatMap((file) => [...readFileSync(file, 'utf8').matchAll(/^ {2}'lightning\/(\w+\.\w+)':/gm)].map(([, name]) => name!)),
);

const stubs = stubsOf();
for (const name of NOT_IN_THE_STUBS) stubs.set(name, []);
const components: { name: string; by: string | null }[] = [];
const modules: { name: string; built: boolean; runs: string[]; missing: string[] }[] = [];
for (const [name, exported] of [...stubs].sort(([a], [b]) => a.localeCompare(b))) {
  const found = fileOf(name);
  const isModule = exported.length > 0 || OPENED_FROM_CODE.includes(name) || NOT_IN_THE_STUBS.includes(name) || /^stateManager/.test(name);
  if (!isModule) {
    components.push({ name: `lightning-${name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}`, by: found?.by ?? null });
    continue;
  }
  const own = found ? parse(readFileSync(found.file, 'utf8'))[1].map(({ n }) => n).filter((each) => each !== 'default') : [];
  const all = [...new Set([...exported, ...(NOT_IN_THE_STUBS.includes(name) ? own : [])])].filter((each) => !HELPER.test(each));
  const runs = all.filter((each) => own.includes(each) || answered.has(`${name}.${each}`));
  modules.push({ name: `lightning/${name}`, built: !!found || runs.length > 0, runs, missing: all.filter((each) => !runs.includes(each)) });
}
writeFileSync(OUT, `${JSON.stringify({ components, modules }, null, 1)}\n`);
console.log(`supported Lightning  ${components.filter(({ by }) => by).length} of ${components.length} components, ${modules.filter(({ built }) => built).length} of ${modules.length} modules`);
