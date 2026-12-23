// One UI API request inside its transaction: the adapter run, its errors as the component's, and whether it may save.

import type { NativeContext } from '@napex/plugin-api';
import { forbidDml } from '@napex/stdlib';
import type { CallOutcome, Json, UiCall } from '../live-org.ts';
import { uiContext } from './context.ts';
import { SavedUiError, UiError } from './errors.ts';
import type { UiAdapter } from './index.ts';
import type { Layouts } from './layouts.ts';

/** The outcome, and whether what the request saved is to be committed. */
export function answerUi(ctx: NativeContext, adapter: UiAdapter, request: UiCall, layouts: Layouts, warn: (message: string) => void): { outcome: CallOutcome; keep: boolean } {
  const ui = uiContext(ctx, layouts, warn);
  const profile = ui.access.profile();
  if (profile?.unknown) warn(`the source does not hold the ${profile.name} profile, so its object and field permissions are not checked`);
  if (!adapter.writes) forbidDml(ctx);
  let value: Json;
  try {
    value = adapter.run(ui, request.args);
  } catch (err) {
    if (err instanceof UiError) return { outcome: { kind: 'error', error: err.error }, keep: err instanceof SavedUiError };
    throw err;
  }
  return { outcome: { kind: 'result', value }, keep: !!adapter.writes };
}
