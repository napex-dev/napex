// Running test classes, with coverage, covering tests and the gap census: what `napex test` asks for. Its own entry, `@napex/project/testing`, so only a test run loads it.

export type { CensusGap, CensusReport } from './census.ts';
export { coverageReport, coverageVerdict, type Asked, type Coverage, type CoverageTotal, type RunCoverage, type UnitCoverage, type Verdict } from './coverage.ts';
export { FULL_CHECK, type Covering } from './covering.ts';
export { type ClassResult, type MethodSummary } from './results.ts';
export { runTests, type Opened, type TestEvents, type TestReport, type TestRequest } from './run-tests.ts';
export { featureOf } from './stops.ts';
export { TestRefused } from './session.ts';
