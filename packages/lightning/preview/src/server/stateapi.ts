// What the pages ask about preview states: what a URL's state holds, a change to its unsaved mocks, and saving it.

import { isDeepStrictEqual } from 'node:util';
import type { Json, PreviewUser } from '@napex/project/live';
import type { CompileProblem } from '../modules/index.ts';
import type { Session } from '../session/index.ts';
import { changed, mockFor, mockProblem, readDraft, readStates, scenarioOf, statesProblem, writeDraft, writeState, type Changes, type Mock, type Scenario, type StateDef } from '../states/index.ts';

export interface ScenarioView extends Scenario {
  imported: string[];
  warnings: string[];
  previewUser?: PreviewUser;
  refused?: string;
  fileProblem?: CompileProblem;
}

const source = (session: Session) => ({ base: session.source.project.base, cacheDir: session.cacheDir });

export async function scenarioView(session: Session, component: string, search: string): Promise<ScenarioView> {
  const scenario = scenarioOf(source(session), component, new URLSearchParams(search));
  const imported = session.source.imported(component);
  const view: ScenarioView = { ...scenario, imported, warnings: session.source.unimported(component), fileProblem: statesProblem(session.source.project.base, component) };
  if (view.recordId && !view.objectApiName) {
    const { sobject, problem } = await session.org.ask('objectOf', view.recordId);
    view.objectApiName = sobject;
    if (problem) view.warnings.push(`record ${view.recordId} could not be looked up: ${problem}`);
  }
  const found = await session.calls.userFor({ user: scenario.user, calloutMock: scenario.calloutMock });
  if ('refused' in found) view.refused = found.refused;
  else view.previewUser = found.user;
  return view;
}

export function changeDraft(session: Session, component: string, search: string, changes: { [name: string]: Mock | null | 'state' }): { draft?: string } | { error: string } {
  const query = new URLSearchParams(search);
  const state = query.get('state');
  const held = (state && readStates(session.source.project.base, component).states[state]?.mocks) || {};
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

export function saveState(session: Session, component: string, search: string, name: string, props: { [name: string]: Json }): { state: string; file: string } | { error: string } {
  if (!name.trim()) return { error: 'a state needs a name' };
  if (!session.source.components().has(component)) return { error: `no component ${component}` };
  const scenario = scenarioOf(source(session), component, new URLSearchParams(search));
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
    return { state: name.trim(), file: writeState(session.source.project.base, component, name.trim(), state) };
  } catch (err) {
    return { error: (err as Error).message };
  }
}
