// What the pages ask about preview states: what a URL's state holds, a change to its unsaved mocks, and saving it.

import { isDeepStrictEqual } from 'node:util';
import type { Json, PreviewUser } from '@napex/project';
import type { CompileProblem } from './compile.ts';
import { mockFor, readDraft, scenarioOf, writeDraft, changed, type Changes, type Scenario } from './scenario.ts';
import type { Session } from './session.ts';
import { statesProblem } from './statecheck.ts';
import { mockProblem, readStates, writeState, type Mock, type StateDef } from './states.ts';

export interface ScenarioView extends Scenario {
  /** What can be mocked: what the component and its children import. */
  imported: string[];
  /** Mocked names nothing imports, with their lines. */
  warnings: string[];
  /** Who the page calls as: the chosen user, or the project's. */
  previewUser?: PreviewUser;
  /** Why the chosen user or the callout mock cannot be had. */
  refused?: string;
  fileProblem?: CompileProblem;
}

const source = (session: Session) => ({ base: session.project.base, cacheDir: session.cacheDir });

export async function scenarioView(session: Session, component: string, search: string): Promise<ScenarioView> {
  const scenario = scenarioOf(source(session), component, new URLSearchParams(search));
  const imported = session.components().has(component) ? session.imported(component) : [];
  const view: ScenarioView = { ...scenario, imported, warnings: session.unimported(component), fileProblem: statesProblem(session.project.base, component) };
  // The record's object is what a record page would pass with its Id.
  if (view.recordId && !view.objectApiName) view.objectApiName = await session.org.objectOf(view.recordId);
  const found = await session.userFor({ user: scenario.user, calloutMock: scenario.calloutMock });
  if ('refused' in found) view.refused = found.refused;
  else view.previewUser = found.user;
  return view;
}

/**
 * Sets or clears the unsaved mock of methods over the URL's state: undefined-like `'state'` goes back to what the
 * state says, null lets the real Apex answer. Gives the name of the draft that is left, if any is.
 */
export function changeDraft(session: Session, component: string, search: string, changes: { [name: string]: Mock | null | 'state' }): { draft?: string } | { error: string } {
  const query = new URLSearchParams(search);
  const state = query.get('state');
  const held = (state && readStates(session.project.base, component).states[state]?.mocks) || {};
  // A new draft over gone ones would hold these changes alone, and what else was mocked would run real Apex.
  const scenario = scenarioOf(source(session), component, query);
  if (scenario.draftGone) return { error: scenario.problem!.message };
  const draft: Changes = { ...readDraft(session.cacheDir, query.get('draft') ?? '') };
  for (const [name, mock] of Object.entries(changes)) {
    if (mock && mock !== 'state') {
      const wrong = mockProblem(mock);
      if (wrong) return { error: wrong.message };
    }
    for (const given of Object.keys(draft)) if (given.toLowerCase() === name.toLowerCase()) delete draft[given];
    if (mock !== 'state' && !isDeepStrictEqual(mock, mockFor(held, name) ?? null)) draft[name] = mock;
  }
  return Object.keys(draft).length ? { draft: writeDraft(session.cacheDir, draft) } : {};
}

/** Writes what the page shows as a state of the component's file. `props` are the URL's, as values. */
export function saveState(session: Session, component: string, search: string, name: string, props: { [name: string]: Json }): { state: string; file: string } | { error: string } {
  if (!name.trim()) return { error: 'a state needs a name' };
  if (!session.components().has(component)) return { error: `no component ${component}` };
  const scenario = scenarioOf(source(session), component, new URLSearchParams(search));
  // What the page shows is not all of the state then, and writing it would drop the rest.
  if (scenario.problem) return { error: scenario.problem.message };
  const mocks = changed({}, scenario.mocks);
  const all = { ...scenario.props, ...props };
  const state: StateDef = {
    ...(Object.keys(mocks).length && { mocks }),
    ...(Object.keys(all).length && { props: all }),
    ...(scenario.recordId && { recordId: scenario.recordId }),
    ...(scenario.objectApiName && { objectApiName: scenario.objectApiName }),
    ...(scenario.user && { user: scenario.user }),
    ...(scenario.calloutMock && { calloutMock: scenario.calloutMock }),
  };
  try {
    return { state: name.trim(), file: writeState(session.project.base, component, name.trim(), state) };
  } catch (err) {
    return { error: (err as Error).message };
  }
}
