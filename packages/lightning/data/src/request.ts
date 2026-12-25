// One UI API request inside its transaction: the adapter run, its errors as the component's, and whether it may save.

import type { Transaction } from '@napex/apex-interpreter';
import { orgRun } from '@napex/apex-classes/apex-host';
import { forbidDml } from '@napex/org/records';
import type { Json, UiCall, UiOutcome } from './shapes.ts';
import { gap, uiContext, type Layouts } from './context.ts';
import { SavedUiError, UiError } from './errors.ts';
import type { UiAdapter } from './adapters.ts';

export function answerUi(tx: Transaction, adapter: UiAdapter, request: UiCall, layouts: Layouts, warn: (message: string) => void): { outcome: UiOutcome; keep: boolean } {
  const { ctx } = tx;
  const ui = uiContext(tx, layouts, warn);
  const profile = ui.access.profile();
  if (profile?.unknown) gap(ui, `the permissions of the ${profile.name} profile, which the source does not hold`);
  if (!adapter.writes) forbidDml(orgRun(ctx));
  let value: Json;
  try {
    value = adapter.run(ui, request.args);
  } catch (err) {
    if (err instanceof UiError) return { outcome: { kind: 'error', error: err.error }, keep: err instanceof SavedUiError };
    throw err;
  }
  return { outcome: { kind: 'result', value }, keep: !!adapter.writes };
}
