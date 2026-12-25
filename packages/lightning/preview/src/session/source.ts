// The project as the preview reads it: its components, what each loads and may mock, and the modules served of them.

import type { OpenedProject } from '@napex/project';
import { builtInCalls, factsOf, findComponents, loadsOf, moduleServer, type CompileProblem, type Component, type Facts, type Loads } from '../modules/index.ts';
import { readStates, unimported } from '../states/index.ts';

const IN_THE_BROWSER = /^(getFieldValue|getFieldDisplayValue|gql|getRecordNotifyChange|notifyRecordUpdateAvailable|generateRecordInputForCreate|generateRecordInputForUpdate|createRecordInputFilteredByEditedFields)$/;

export type Source = ReturnType<typeof previewSource>;

export function previewSource(open: () => OpenedProject, cacheDir: string, broken: (problem: CompileProblem) => void) {
  let project = open();
  const roots = project.sources.map((s) => s.tree.root);
  let components: Map<string, Component> | undefined;
  let facts: Facts | undefined;
  const loads = new Map<string, Loads>();

  const listComponents = () => (components ??= findComponents(roots));
  const projectFacts = () => (facts ??= factsOf(project));
  const modules = moduleServer({ components: listComponents, facts: projectFacts, cacheDir, broken });

  const loadsFor = (name: string): Loads => {
    let held = loads.get(name);
    if (!held) loads.set(name, (held = loadsOf(name, listComponents())));
    return held;
  };

  const imported = (name: string): string[] => {
    const { apex, imports } = loadsFor(name);
    const adapters = [...imports].filter((id) => {
      const [namespace, module = '', member = ''] = id.split(/[/.]/);
      return (member || /Api$|^graphql$/.test(module)) && !IN_THE_BROWSER.test(member) && modules.isStandIn(`${namespace}/${module}`);
    });
    return [...apex, ...adapters].sort();
  };

  return {
    get project() {
      return project;
    },
    roots,
    modules,
    components: listComponents,
    facts: projectFacts,
    loads: loadsFor,
    imported: (name: string) => (listComponents().has(name) ? imported(name) : []),
    unimported: (name: string) => (listComponents().has(name) ? unimported(name, readStates(project.base, name), imported(name), builtInCalls(loadsFor(name).bundles, listComponents())) : []),
    forget() {
      components = undefined;
      loads.clear();
    },
    reopen() {
      project = open();
      facts = undefined;
    },
  };
}
