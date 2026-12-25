// Order of execution, the phases that are not built and read nothing from source: they do nothing (a phase that reads source to stop with a Gap has a module of its own).

import type { Phase } from '../order-of-execution/types.ts';

const nothing: Phase = () => {};

export const isBuilt = (phase: Phase): boolean => phase !== nothing;

export const assignmentRules: Phase = nothing;
export const autoResponseRules: Phase = nothing;

export const escalationRules: Phase = nothing;
export const processes: Phase = nothing;
export const entitlements: Phase = nothing;
export const criteriaBasedSharing: Phase = nothing;

export const commit: Phase = nothing;
export const postCommit: Phase = nothing;
