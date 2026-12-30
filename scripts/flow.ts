import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { basename, join, relative, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { aboutText, nearText } from '../packages/conformance/src/flows/about.ts';
import { readUsage } from '../packages/conformance/src/flows/flow-format.ts';
import { problemsOf } from '../packages/conformance/src/flows/flow-problems.ts';
import type { FlowSpec } from '../packages/conformance/src/flows/flow-spec.ts';
import { specText } from '../packages/conformance/src/flows/flow-text.ts';
import { metadataOf, xmlOf } from '../packages/conformance/src/flows/flow-xml.ts';
import type { CompileProblem } from '../packages/conformance/src/recordings.ts';
import { flowProblemsIn } from '../packages/conformance/src/scratch-orgs/deploy.ts';
import { inPoolTurn, openPool, poolAliases } from '../packages/conformance/src/scratch-orgs/pool.ts';
import { openScratchOrg, type ScratchOrg } from '../packages/conformance/src/scratch-orgs/scratch-org.ts';
import * as elements from '../packages/flow/src/elements/index.ts';
import { parseXml, type XmlNode } from '../packages/schema/src/index.ts';
import { rootOf } from './repo-root.mjs';

const USAGE = `npm run -s flow -- <command>
  about [name]          the flow format: an element, type, field, enum or value, how many real flows use it, and a flow that shows it
  read <flow>           a flow of the conformance org, or a .flow-meta.xml file, as a spec
  check <spec>...       types, names and references of the flows of a spec, without an org
  check <spec>... --org then asks a scratch org, in one check-only deploy with every flow's own errors
  write <spec>...       checks, and writes the flow files of the conformance org
  deploy <spec>...      checks, writes, and deploys the flows to every org of the pool
A spec is a .ts file in .flows/ whose default export is flow(...) or a list of them. Example: docs/agents/recipes/flow-generator.md`;

const SUFFIX = '.flow-meta.xml';
const root = rootOf([]);
const flowsDir = join(root, 'packages/conformance/org/main/default/flows');

interface FlowFile {
  name: string;
  node: XmlNode;
  xml: string;
}

function refuse(message: string): never {
  console.error(`flow: ${message}`);
  process.exit(2);
}

const orgFlows = (): string[] => readdirSync(flowsDir).filter((f) => f.endsWith(SUFFIX));

function flowPath(named: string): string {
  if (existsSync(named)) return resolve(named);
  const found = orgFlows().find((f) => f.toLowerCase() === `${named}${SUFFIX}`.toLowerCase());
  if (found) return join(flowsDir, found);
  const near = orgFlows().map((f) => basename(f, SUFFIX)).filter((f) => f.toLowerCase().includes(named.toLowerCase())).slice(0, 10);
  return refuse(`no flow ${named}${near.length ? `: did you mean ${near.join(', ')}?` : ''}`);
}

function typecheck(specs: string[]): void {
  const folder = join(root, 'node_modules/.cache/napex-flow');
  mkdirSync(folder, { recursive: true });
  const config = join(folder, 'tsconfig.json');
  writeFileSync(config, JSON.stringify({ extends: join(root, 'tsconfig.json'), compilerOptions: { noUnusedLocals: false }, include: [], files: specs }));
  const { status, stdout, stderr } = spawnSync(process.execPath, [join(root, 'node_modules/typescript/bin/tsc'), '-p', config], { cwd: root, encoding: 'utf8' });
  if (status !== 0) refuse(`the types refuse the spec:\n${stdout}${stderr}`.trimEnd());
}

async function flowsOf(given: string[]): Promise<FlowFile[]> {
  if (!given.length) refuse(`name a spec\n${USAGE}`);
  const specs = given.map((path) => resolve(path));
  for (const path of specs) {
    if (!existsSync(path)) refuse(`no file ${path}`);
    if (!path.endsWith('.ts') || relative(root, path).startsWith('..')) refuse(`${path} is no spec: write it as a .ts file in ${join(root, '.flows')}`);
  }
  typecheck(specs);
  const loaded = await Promise.all(specs.map(async (path) => ((await import(pathToFileURL(path).href)) as { default?: FlowSpec | readonly FlowSpec[] }).default ?? refuse(`${path} has no default export`)));
  const flows = loaded.flat().map((spec: FlowSpec) => {
    const node = metadataOf(spec);
    return { name: spec.name, node, xml: xmlOf(node) };
  });
  const names = flows.map((f) => f.name.toLowerCase());
  for (const [i, name] of names.entries()) if (names.indexOf(name) !== i) refuse(`two flows are named ${flows[i]!.name}`);
  report(new Map(flows.map((f) => [f.name, problemsOf(f.node)])), 'the format');
  return flows;
}

function report(problems: ReadonlyMap<string, readonly string[]>, by: string): void {
  const wrong = [...problems].filter(([, own]) => own.length);
  if (!wrong.length) return;
  console.log(wrong.map(([name, own]) => `${name}\n${own.map((p) => `  ${p}`).join('\n')}`).join('\n'));
  refuse(`${by} refuses ${wrong.length} flow${wrong.length === 1 ? '' : 's'}`);
}

const texts = (problems: ReadonlyMap<string, readonly CompileProblem[]>): Map<string, string[]> => new Map([...problems].map(([name, own]) => [name, own.map((p) => p.message)]));

function write(flows: readonly FlowFile[]): void {
  for (const { name, xml } of flows) {
    const path = join(flowsDir, `${name}${SUFFIX}`);
    const onMain = spawnSync('git', ['show', `origin/main:${relative(root, path)}`], { cwd: root, encoding: 'utf8' });
    if (onMain.status === 0 && onMain.stdout !== xml) refuse(`${name} is on main and its recordings share the orgs: give your flow another name`);
  }
  for (const { name, xml } of flows) writeFileSync(join(flowsDir, `${name}${SUFFIX}`), xml);
  console.log(`wrote ${flows.length} to ${relative(root, flowsDir)}`);
}

const quietPool = () => openPool(undefined, undefined, (line) => console.error(line));

async function anyOrg(): Promise<ScratchOrg> {
  const aliases = poolAliases();
  const from = Math.floor(Math.random() * aliases.length);
  const failures: string[] = [];
  for (const alias of [...aliases.slice(from), ...aliases.slice(0, from)]) {
    const org = await openScratchOrg(alias).catch((err: Error) => void failures.push(`${alias}: ${err.message}`));
    if (org) return org;
  }
  return refuse(`no org of the pool answers:\n${failures.join('\n')}`);
}

async function askOrg(flows: FlowFile[]): Promise<void> {
  const problems = await flowProblemsIn(await anyOrg(), flows, { keep: false });
  report(texts(problems), 'the org');
  console.log(`the org accepts ${flows.length}`);
}

async function deploy(flows: FlowFile[]): Promise<void> {
  const pool = await quietPool();
  const done = await Promise.all(pool.map((org) => inPoolTurn([org], async () => ({ org: org.targetOrg, problems: await flowProblemsIn(org, flows, { keep: true }) }))));
  for (const { org, problems } of done) report(texts(problems), org);
  console.log(`deployed ${flows.length} to ${done.map((d) => d.org).join(', ')}`);
}

const [command, ...rest] = process.argv.slice(2);
const given = rest.filter((a) => !a.startsWith('--'));

switch (command) {
  case 'about': {
    const flows = orgFlows().map((f) => {
      const text = readFileSync(join(flowsDir, f), 'utf8');
      return { name: basename(f, SUFFIX), xml: parseXml(text, f), size: text.length };
    });
    console.log(aboutText(given[0], { usage: readUsage(), runs: new Set(Object.keys(elements)), flows }) ?? refuse(`the flow format has no ${given[0]}${nearText(given[0]!)}`));
    break;
  }
  case 'read': {
    if (!given[0]) refuse(`name a flow\n${USAGE}`);
    const path = flowPath(given[0]);
    process.stdout.write(specText(basename(path, SUFFIX), parseXml(readFileSync(path, 'utf8'), path)));
    break;
  }
  case 'check': {
    const flows = await flowsOf(given);
    if (rest.includes('--org')) await askOrg(flows);
    else console.log(`${flows.length} right by the format: add --org to ask a scratch org`);
    break;
  }
  case 'write':
    write(await flowsOf(given));
    break;
  case 'deploy': {
    const flows = await flowsOf(given);
    write(flows);
    await deploy(flows);
    break;
  }
  default:
    refuse(USAGE);
}
