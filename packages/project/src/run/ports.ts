// Connects the ports of a run: the Flow runner and the jobs, over what a running Apex program lends them.

import { FlowRunner, type FlowDefinition } from '@napex/flow';
import type { RuntimeOptions } from '@napex/apex-interpreter';
import { flowHost, jobHost, jobRunner } from '@napex/apex-classes/apex-host';

const jobs = jobRunner(jobHost);

export const connectedPorts = (flows: ReadonlyMap<string, FlowDefinition> = new Map()): Pick<RuntimeOptions, 'flows' | 'jobs'> => ({ flows: new FlowRunner(flows, flowHost), jobs });
