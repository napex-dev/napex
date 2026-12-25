// The UI API of a live org: which adapters it answers, and one request answered inside its transaction (docs/explanation/design/preview.md).

import type { Transaction } from '@napex/apex-interpreter';
import { UI_ADAPTERS } from './adapters.ts';
import { projectLayouts, type UiSource } from './layouts/layouts.ts';
import { answerUi } from './request.ts';
import type { UiCall, UiOutcome } from './shapes.ts';

export type { Json, UiCall, UiOutcome } from './shapes.ts';
export { UNRECORDED } from './unrecorded.ts';

export const answersAdapter = (name: string): boolean => Object.hasOwn(UI_ADAPTERS, name);

export interface UiApi {
  writes(adapter: string): boolean;
  answer(tx: Transaction, request: UiCall, warn: (message: string) => void): { outcome: UiOutcome; keep: boolean };
}

export function uiApi(project: UiSource): UiApi {
  const layouts = projectLayouts(project);
  return {
    writes: (adapter) => !!UI_ADAPTERS[adapter]!.writes,
    answer: (tx, request, warn) => answerUi(tx, UI_ADAPTERS[request.adapter]!, request, layouts, warn),
  };
}
