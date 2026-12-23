// Order of execution, the phases that are not built and read nothing from source: they do nothing (a phase that reads source to stop with a Gap has a module of its own).

import type { Phase } from './types.ts';

/** A phase with nothing to run yet: no source of any object feeds it, so it does nothing. A phase whose automation the mirror reads from source stops with a Gap in a module of its own (workflow-rules.ts, record-flows.ts). */
const nothing: Phase = () => {};

export const assignmentRules: Phase = nothing;
export const autoResponseRules: Phase = nothing;

export const escalationRules: Phase = nothing;
export const processes: Phase = nothing;
export const entitlements: Phase = nothing;
export const criteriaBasedSharing: Phase = nothing;

/** Commit is the save's end: the store holds the attempt's writes already, and a rollback undoes them. */
export const commit: Phase = nothing;
export const postCommit: Phase = nothing;
