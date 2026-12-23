// What was measured: the recorded NPSP run, the timed public projects and the conformance cases.
import history from '../../../packages/conformance/coverage-history.json';
import benchmarks from '../data/benchmarks.json';
import run from '../data/run.json';

export const n = (x: number) => x.toLocaleString('en-US');
export const s = (ms: number) => `${(ms / 1000).toFixed(1)} s`;

/** A share in percent, which is 100% only when it is all of them. */
export const percent = (part: number, all: number) => (part === all ? '100%' : `${Math.min(99.9, (100 * part) / all).toFixed(1)}%`);

const NAMES: Record<string, string> = { NebulaLogger: 'Nebula Logger', ApexTestKit: 'Apex Test Kit', SObjectFabricator: 'SObject Fabricator', 'declarative-lookup-rollup-summaries': 'DLRS', 'trigger-actions-framework': 'Trigger Actions Framework' };
export const projects = benchmarks.projects.map((project) => ({ ...project, name: NAMES[project.name] ?? project.name, tests: project.pass + project.fail + project.gaps })).sort((a, b) => b.tests - a.tests);
export const measured = benchmarks;
export const conformance = history.at(-1)!.conformance as { cases: number; pass: number };
const sum = (at: 2 | 3 | 4) => run.classes.reduce((total, row) => total + (row[at] as number), 0);
export const demo = { run, pass: sum(2), tests: sum(2) + sum(3) + sum(4), seconds: Math.ceil(run.ms / 1000) };

export const INSTALL = 'npm install -g @napex/cli';
export const AGENT = `Work test first, and run Apex locally with Napex, never by deploying. Install it with "npm install -g @napex/cli".
1. Write one failing test and run it: napex test MyClassTest.myMethod --json
2. Write the least code that makes it pass, and run it again.
3. Run the neighbours: napex test --covering MyClass --json
4. Before you finish, run everything: napex test --all --json
"not implemented" means Napex lacks a feature, not that the code is wrong: report it, do not change the code to avoid it.
Docs: https://napex.dev/llms.txt`;
