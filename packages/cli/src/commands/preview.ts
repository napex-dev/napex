// `napex preview [component]`: serves the project's Lightning web components over the seed data and logs what they do until it is stopped.

import { existsSync } from 'node:fs';
import { extname, resolve } from 'node:path';
import { findProjectRoot } from '@napex/project';
import type { ComponentState, Logged, Prepared } from '@napex/preview';
import { CliError, type Invocation } from '../invocation.ts';
import type { PreviewOrgData } from '../previeworg.ts';
import { missingPreviewPackages } from '../previewdeps.ts';
import { previewLines, problemLines } from '../previewformat.ts';
import { loadSeed, openOrFail } from './support.ts';
import { NODE_FLAGS } from '../testpool.ts';
import { projectFor } from '../testrun.ts';

/** The entries a second command shows of the running preview's log. */
const RECENT = 20;

/** The number a flag gives, at least `min`; undefined when the flag is not given. */
function numberOf(inv: Invocation, flag: string, min: number): number | undefined {
  const text = inv.value(flag);
  if (text === undefined) return undefined;
  const value = Number(text);
  if (!Number.isInteger(value) || value < min || value > 65_535) throw new CliError(`${flag} needs a whole number, got ${text}`);
  return value;
}

/** The one of `allowed` a flag gives; undefined when the flag is not given. */
function oneOf<T extends string>(inv: Invocation, flag: string, allowed: T[]): T | undefined {
  const text = inv.value(flag);
  if (text !== undefined && !allowed.includes(text as T)) throw new CliError(`${flag} takes ${allowed.join(' or ')}, got ${text}`);
  return text as T | undefined;
}

function stateOf(inv: Invocation): ComponentState {
  const props: Record<string, string> = {};
  for (const prop of inv.values('--prop')) {
    const eq = prop.indexOf('=');
    if (eq < 1) throw new CliError(`--prop needs <name>=<value>, got ${prop}`);
    props[prop.slice(0, eq)] = prop.slice(eq + 1);
  }
  const { recordId = inv.value('--record-id'), objectApiName, ...rest } = props;
  const user = userOf(inv);
  const forComponent = ['--state', '--as', '--as-profile', '--callout-mock', '--host', '--slds'].find((flag) => inv.value(flag) !== undefined);
  if (forComponent && !inv.args[0]) throw new CliError(`${forComponent} needs a component`);
  const slds = oneOf(inv, '--slds', ['1', '2']);
  return { recordId, objectApiName, props: rest, width: numberOf(inv, '--width', 100), host: oneOf(inv, '--host', ['page', 'modal']), ...(slds && { slds: slds === '2' ? 2 : 1 }), state: inv.value('--state'), ...(user && { user }), calloutMock: inv.value('--callout-mock') };
}

/** The user of the component's page, as its URL says it; the project flags choose the server's own. */
function userOf(inv: Invocation): ComponentState['user'] {
  const username = inv.value('--as');
  const profile = inv.value('--as-profile');
  const list = (flag: string) => inv.value(flag)?.split(',').map((s) => s.trim()).filter(Boolean);
  const [permissionSets, permissionSetGroups, role] = [list('--as-perms'), list('--as-psgs'), inv.value('--as-role')];
  if (username && profile) throw new CliError('--as names an existing user; --as-profile makes one: use one of them');
  if ((permissionSets || permissionSetGroups || role) && !profile) throw new CliError('--as-perms, --as-psgs and --as-role go with --as-profile');
  if (username) return { username };
  return profile ? { profile, ...(permissionSets && { permissionSets }), ...(permissionSetGroups && { permissionSetGroups }), ...(role && { role }) } : undefined;
}

export async function previewCommand(inv: Invocation): Promise<void> {
  const missing = missingPreviewPackages();
  if (missing.length) {
    throw new CliError(`\`napex preview\` needs packages that are not installed: ${missing.join(', ')}. They are optional dependencies of Napex, which --omit=optional leaves out: install it again without that flag (npm install -g @napex/cli, npm install in a project that depends on it).`, 1);
  }
  const name = inv.args[0]?.replace(/^c[-/]/, '');
  const state = stateOf(inv);
  const port = numberOf(inv, '--port', 0);
  const seedDir = inv.value('--seed') && resolve(inv.cwd, inv.value('--seed')!);
  if (seedDir && !existsSync(seedDir)) throw new CliError(`no seed folder ${inv.value('--seed')}`, 1);
  const root = findProjectRoot(inv.cwd);
  // Loaded here so that no other command pays for the compiler and the web server.
  const { buildInterface, componentUrl, findRunning, startPreview, workerOrg } = await import('@napex/preview');
  const setup = JSON.stringify([seedDir ?? null, inv.flags]);

  /** The URL, what the caller should know of the component asked for, and in a second command what the preview logged lately. */
  const print = (url: string, running: boolean, { warnings, problems, log, ...more }: { warnings: string[]; problems: { file: string; line?: number; message: string; code?: string }[]; log?: Logged[]; components?: number }) => {
    if (inv.json) return console.log(JSON.stringify({ type: 'ready', url, running, ...more, warnings, problems, ...(log && { log }) }));
    console.log(url);
    for (const warning of warnings) console.error(`napex: ${warning}`);
    for (const line of problemLines(problems)) console.log(line);
    for (const entry of log ?? []) for (const line of previewLines(entry)) console.log(line);
  };
  /** The warnings and problems of what `prepare` answered, which throws when there is nothing to show. */
  const shown = (prepared: Prepared) => {
    if ('error' in prepared) throw new CliError(prepared.error, 1);
    return prepared;
  };

  const running = root ? await findRunning(root) : undefined;
  if (running) {
    const post = async (path: string, body: unknown) => (await fetch(running.url + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })).json();
    const prepared = name ? shown((await post('/api/prepare', { name, state })) as Prepared) : undefined;
    const { log, problems } = (await (await fetch(`${running.url}/api/state`)).json()) as { log: Logged[]; problems: { file: string; message: string }[] };
    const warnings = [...(prepared?.warnings ?? [])];
    if (running.setup !== setup) {
      const [seed] = JSON.parse(running.setup || '[null]') as [string | null];
      warnings.push(`a preview of this project already runs, with ${seed ? `the seed ${seed}` : 'no seed'}${seedDir === (seed ?? undefined) ? ' and other project flags' : ''}; stop it to use yours`);
    }
    if (port && !running.url.endsWith(`:${port}`)) warnings.push(`--port ${port} is left out: a preview of this project already runs at ${running.url}`);
    const found = [...(prepared?.problems ?? problems)];
    print(name ? componentUrl(running.url, name, prepared!.state) : running.url, true, { warnings, problems: found, log: log.slice(-RECENT) });
    return;
  }

  const project = openOrFail(inv);
  // Read here too, so that a bad seed file ends the command and is not first met by a call.
  if (!loadSeed(inv, project)) return;
  const data: PreviewOrgData = { project: { folder: inv.cwd, flags: inv.flags }, seedDir };
  const org = workerOrg({
    module: new URL(`../previeworg${extname(import.meta.url)}`, import.meta.url).href,
    data,
    // A worker inherits the flags the CLI was started with; a test runner's own are not for a worker.
    ...(!process.execArgv.some((a) => a.includes('preload.mjs')) && { execArgv: NODE_FLAGS }),
  });

  try {
    await buildInterface();
  } catch (err) {
    await org.close();
    throw new CliError((err as Error).message, 1);
  }

  // Nothing is printed of what the preview does until the URL is out.
  let held: Logged[] | undefined = [];
  const tell = (entry: Logged) => {
    if (inv.json) console.log(JSON.stringify(entry));
    else for (const line of previewLines(entry)) console.log(line);
  };
  let preview;
  try {
    preview = await startPreview({
      open: () => projectFor({ folder: inv.cwd, flags: inv.flags }),
      org,
      port,
      setup,
      onEntry: (entry) => void (held ? held.push(entry) : tell(entry)),
    });
  } catch (err) {
    await org.close();
    if ((err as NodeJS.ErrnoException).code === 'EADDRINUSE') throw new CliError(`port ${port} is in use`, 1);
    throw err;
  }

  // The server outlives whatever a save or a page sets off.
  const survive = (err: unknown) => console.error(`napex: ${err instanceof Error ? (err.stack ?? err.message) : String(err)}`);
  process.on('uncaughtException', survive);
  process.on('unhandledRejection', survive);
  const stopped = new Promise<void>((done) => {
    const stop = () => void preview.close().then(done);
    process.once('SIGINT', stop);
    process.once('SIGTERM', stop);
  });

  let prepared;
  try {
    prepared = name ? shown(await preview.prepare(name, state)) : undefined;
  } catch (err) {
    await preview.close();
    throw err;
  }
  const url = name ? componentUrl(preview.url, name, prepared!.state) : preview.url;
  if (!inv.json) console.error(` ${preview.components.length} components, Ctrl-C to stop`);
  print(url, false, { components: preview.components.length, warnings: prepared?.warnings ?? [], problems: prepared?.problems ?? [] });
  // What the check logged is in the problems just printed.
  for (const entry of held) if (entry.type !== 'compile') tell(entry);
  held = undefined;

  // Runs until it is told to stop.
  await stopped;
}
