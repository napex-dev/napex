// Wiring a run of an opened project: the ports, the runtime per root with what it reaches loaded, and what that reach leaves unsupported.

export { commitTransaction } from './commit.ts';
export { gaps, type Gap } from './gaps.ts';
export { connectedPorts } from './ports.ts';
export { projectNames } from './project-names.ts';
export { isTestClass, namedBy, namesUnit, reachable } from './reach.ts';
export { assembleRun, projectClasses, runScript, type ProjectRun } from './run.ts';
