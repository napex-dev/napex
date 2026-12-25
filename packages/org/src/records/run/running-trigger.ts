// The trigger whose body is running, if one is.

import type { OrgRun } from './run-state.ts';
import type { TriggerContext } from './trigger-context.ts';

export const runningTrigger = ({ saves }: OrgRun): TriggerContext | undefined => saves.triggers.at(-1);

export const addErrorShowsOnPage = (run: OrgRun, inTest: boolean): boolean => inTest && !runningTrigger(run);
