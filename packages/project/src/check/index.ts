// Checking a project and finding its gaps, without running it: what `napex check` and `napex gaps` ask for. Its own entry, `@napex/project/check`.

export { checkProject, type CheckReport, type CheckRequest } from './check-request.ts';
export { sfRetriever } from './fetch.ts';
export { findGaps, type GapReport } from './gapscan.ts';
export { shareableGaps, type ShareableGaps } from './shareable-gaps.ts';
