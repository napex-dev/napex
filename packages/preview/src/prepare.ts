// What is checked before a component's URL is given out, the same for the command that starts a preview and one that finds it running.

import { slds2Dir } from './packages.ts';
import { propsOf } from './props.ts';
import type { CompileProblem } from './compile.ts';
import type { Session } from './session.ts';
import type { ComponentState } from './state-url.ts';
import { statesProblem } from './statecheck.ts';
import { readStates } from './states.ts';

export type Prepared =
  /** There is nothing to give a URL of. */
  | { error: string }
  | { state: ComponentState; warnings: string[]; problems: CompileProblem[] };

export async function prepare(session: Session, name: string, given: ComponentState): Promise<Prepared> {
  const component = session.components().get(name);
  if (!component) {
    const names = [...session.components().values()].filter((c) => c.visual).map((c) => c.name);
    return { error: `no component ${name} in the project${names.length ? `; there is ${names.slice(0, 20).join(', ')}` : ''}` };
  }
  if (!component.visual) return { error: `${name} is a module without markup: other components import it, and there is nothing to preview` };
  const state = { ...given };
  const warnings: string[] = [];
  const file = readStates(session.project.base, name);
  const broken = statesProblem(session.project.base, name);
  if (state.state !== undefined && broken) return { error: `${broken.file}:${broken.line} ${broken.message}` };
  const names = Object.keys(file.states);
  const held = state.state !== undefined && Object.hasOwn(file.states, state.state) ? file.states[state.state] : undefined;
  if (state.state !== undefined && !held) return { error: `${name} has no preview state '${state.state}'; ${names.length ? `it has ${names.join(', ')}` : `it has none, and ${file.file} is where they go`}` };
  if (state.slds === 2 && !slds2Dir(session.project.base)) warnings.push('SLDS 2 is not installed, so the component is drawn with SLDS 1: npm install @salesforce-ux/design-system-2');
  warnings.push(...session.unimported(name));
  const known = propsOf(component).props.map((p) => p.name);
  for (const prop of Object.keys({ ...held?.props, ...state.props })) {
    if (!known.includes(prop)) warnings.push(`${name} has no @api property '${prop}'; it has ${known.length ? known.join(', ') : 'none besides the record'}`);
  }
  const recordId = state.recordId ?? held?.recordId;
  if (recordId) {
    const sobject = await session.org.objectOf(recordId);
    if (!sobject) warnings.push(`no record ${recordId} in the data`);
    // The record's object is what a record page would pass with its Id.
    if (state.recordId) state.objectApiName ??= sobject;
  }
  const calloutMock = state.calloutMock ?? held?.calloutMock;
  if (calloutMock) {
    const classes = await session.org.calloutMocks();
    if (!classes.some((c) => c.toLowerCase() === calloutMock.toLowerCase())) return { error: `no HttpCalloutMock class ${calloutMock}; ${classes.length ? `there is ${classes.join(', ')}` : 'the project has none'}` };
  }
  const user = state.user ?? held?.user;
  if (user) {
    const found = await session.org.userFor({ user, calloutMock });
    if ('refused' in found) return { error: found.refused };
  }
  const problems = await session.check(name, Object.keys(held?.mocks ?? {}));
  if (broken) problems.push(broken);
  return { state, warnings, problems };
}
