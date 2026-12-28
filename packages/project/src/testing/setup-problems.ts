// What a project's setup lacks, told from the test classes it stopped, with how to fix it (docs/explanation/design/tests.md).

import { codeOnly, type OpenedProject } from '../open/index.ts';
import type { ClassResult } from './results.ts';
import { featureOf, type SetupProblem } from './stops.ts';

const PACKAGED_NAME = /\b([a-z][a-z0-9]*(?:_[a-z0-9]+)*)__[a-z]\w*?__(?:c|r|e|b|x|mdt|share|history|feed|kav|pc|pr)\b/gi;

const namespacesIn = (text: string): string[] => [...text.matchAll(PACKAGED_NAME)].map((m) => m[1]!.toLowerCase());

const FETCH = '`napex check --fetch-missing --target-org <org>` retrieves what your source lacks';

function fixOf(feature: string): string {
  if (/key prefix/.test(feature)) return 'if the Id comes from your org, name its object with --key-prefix <Object__c>=<abc>';
  if (/static resource/.test(feature)) return "add the resource's file to your project's staticresources folder";
  if (/org setting/.test(feature)) return 'add the flag it names to .napexrc';
  return FETCH;
}

function packagesProblem(missing: string[]): Pick<SetupProblem, 'problem' | 'fix'> {
  const [first] = missing;
  const one = missing.length === 1;
  return {
    problem: `the package${one ? '' : 's'} ${missing.join(', ')} ${one ? 'is' : 'are'} not loaded, and your code uses ${one ? 'its' : 'their'} objects and fields`,
    fix: `add --source ${first}=<folder of its source>${one ? '' : ', and one for each other package,'} to .napexrc; without the source, ${FETCH}`,
  };
}

export function setupProblems(project: Pick<OpenedProject, 'classes' | 'triggers' | 'sources' | 'config' | 'namespace'>, results: readonly ClassResult[]): SetupProblem[] {
  const loaded = new Set([project.namespace, ...project.sources.map((s) => s.namespace), ...(project.config.packages ?? []).map((p) => p.namespace)].flatMap((n) => (n ? [n.toLowerCase()] : [])));
  const notLoaded = (text: string) => namespacesIn(text).filter((n) => !loaded.has(n));
  const found = new Map<string, { methods: number; stops: Set<string> }>();
  const PACKAGES = '';
  const add = (key: string, name: string, methods: number) => {
    const item = found.get(key) ?? { methods: 0, stops: new Set<string>() };
    item.methods += methods;
    item.stops.add(name);
    found.set(key, item);
  };
  for (const r of results) {
    if (r.status === 'compile-error' && notLoaded(r.compileProblem ?? '').length) add(PACKAGES, r.className, 0);
    if (r.methods.some((m) => /^compile error: /.test(m.message ?? '') && notLoaded(m.message!).length)) add(PACKAGES, r.className, 0);
    for (const m of r.methods) {
      if (m.stoppedBy !== 'setup') continue;
      const feature = featureOf(m.notImplemented!);
      add(notLoaded(feature).length ? PACKAGES : feature, r.className, 1);
    }
  }
  const missingPackages = () => [...new Set([...new Set(project.classes.values()), ...project.triggers].flatMap((u) => (u.namespace ? [] : notLoaded(codeOnly(u.source)))))].sort();
  const named = (key: string) => {
    if (key !== PACKAGES) return { problem: key, fix: fixOf(key) };
    const inProblems = results.flatMap((r) => notLoaded([r.compileProblem, ...r.methods.map((m) => m.notImplemented)].join(' ')));
    return packagesProblem([...new Set([...missingPackages(), ...inProblems])].sort());
  };
  return [...found]
    .map(([key, { methods, stops }]) => ({ ...named(key), classes: stops.size, methods, stops: [...stops].sort((a, b) => a.localeCompare(b)) }))
    .sort((a, b) => b.classes - a.classes || b.methods - a.methods || a.problem.localeCompare(b.problem));
}
