// What a run calls upwards: the compiled form of a body, and the NativeContext a native member is given.

import { CallContext } from './context.ts';
import type { RunHost } from '../run/run.ts';
import { accessorBody, constructorBody, initializersOf, methodBody, modeOf, runScript } from '../compile/bodies.ts';

export const runHost: RunHost = {
  method: (rt, m, owned) => methodBody(modeOf(rt), m, owned),
  constructorBody: (rt, c) => constructorBody(modeOf(rt), c),
  accessor: (rt, prop, accessor) => accessorBody(modeOf(rt), prop, accessor),
  initializers: (rt, decl, isStatic) => initializersOf(modeOf(rt), decl, isStatic),
  script: runScript,
  context: (rt, loc, stack, calling) => new CallContext(rt, loc, stack, calling),
};
