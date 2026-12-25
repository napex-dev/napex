// What is checked before a component's URL is given out, the same for the command that starts a preview and one that finds it running.

import { classOf, propsOf, slds2Dir, type CompileProblem } from '../modules/index.ts';
import { readStates, statesProblem, type ComponentState } from '../states/index.ts';
import type { PreviewOrg } from '../org/index.ts';
import type { Problems } from './problems.ts';
import type { Source } from './source.ts';

export interface Preparing {
  source: Source;
  problems: Problems;
  org: PreviewOrg;
}

export type Prepared =
  | { error: string }
  | { state: ComponentState; warnings: string[]; problems: CompileProblem[] };

export async function prepare(session: Preparing, name: string, given: ComponentState): Promise<Prepared> {
  const component = session.source.components().get(name);
  if (!component) {
    const names = [...session.source.components().values()].filter((c) => c.visual).map((c) => c.name);
    return { error: `no component ${name} in the project${names.length ? `; there is ${names.slice(0, 20).join(', ')}` : ''}` };
  }
  if (!component.visual) return { error: `${name} is a module without markup: other components import it, and there is nothing to preview` };
  const state = { ...given };
  const warnings: string[] = [];
  const file = readStates(session.source.project.base, name);
  const broken = statesProblem(session.source.project.base, name);
  if (state.state !== undefined && broken) return { error: `${broken.file}:${broken.line} ${broken.message}` };
  const names = Object.keys(file.states);
  const held = state.state !== undefined && Object.hasOwn(file.states, state.state) ? file.states[state.state] : undefined;
  if (state.state !== undefined && !held) return { error: `${name} has no preview state '${state.state}'; ${names.length ? `it has ${names.join(', ')}` : `it has none, and ${file.file} is where they go`}` };
  if (state.slds === 2 && !slds2Dir(session.source.project.base)) warnings.push('SLDS 2 is not installed, so the component is drawn with SLDS 1: npm install @salesforce-ux/design-system-2');
  warnings.push(...session.source.unimported(name));
  const known = propsOf(component).props.map((p) => p.name);
  for (const prop of Object.keys({ ...held?.props, ...state.props })) {
    if (!known.includes(prop)) warnings.push(`${name} has no @api property '${prop}'; it has ${known.length ? known.join(', ') : 'none besides the record'}`);
  }
  const recordId = state.recordId ?? held?.recordId;
  if (recordId) {
    const { sobject, problem } = await session.org.ask('objectOf', recordId);
    if (problem) warnings.push(`record ${recordId} could not be looked up: ${problem}`);
    else if (!sobject) warnings.push(`no record ${recordId} in the data`);
    if (state.recordId) state.objectApiName ??= sobject;
  }
  const calloutMock = state.calloutMock ?? held?.calloutMock;
  if (calloutMock) {
    const classes = await session.org.ask('calloutMocks');
    if (!classes.some((c) => c.toLowerCase() === calloutMock.toLowerCase())) return { error: `no HttpCalloutMock class ${calloutMock}; ${classes.length ? `there is ${classes.join(', ')}` : 'the project has none'}` };
  }
  const user = state.user ?? held?.user;
  if (user) {
    const found = await session.org.ask('userFor', { user, calloutMock });
    if ('refused' in found) return { error: found.refused };
  }
  const problems = await compileCheck(session, name, Object.keys(held?.mocks ?? {}));
  if (broken) problems.push(broken);
  return { state, warnings, problems };
}

async function compileCheck({ source, problems, org }: Preparing, name: string, mocked: string[]): Promise<CompileProblem[]> {
  await source.modules.ready;
  const { bundles, apex } = source.loads(name);
  const answered = new Set(mocked.map((id) => id.toLowerCase()));
  const found: CompileProblem[] = [];
  for (const bundle of bundles) {
    const component = source.components().get(bundle);
    if (!component) continue;
    for (const problem of source.modules.checkBundle(component.dir)) {
      problems.broken(problem);
      found.push(problem);
    }
  }
  const unmocked = [...apex].filter((method) => !answered.has(method.toLowerCase()));
  for (const className of new Set(unmocked.map(classOf))) {
    const problem = await org.ask('check', className);
    if (problem) found.push(problems.reported(problem));
  }
  return found;
}
