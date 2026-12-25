// Flow.Interview: starting an autolaunched flow from Apex (case core/035): createInterview, start, getVariableValue. The classes Flow.Interview.<Name> of the project's flows come from the Flow runner.

import { programOf } from '@napex/apex-model/host';
import { ApexException, NotImplementedError, defineNativeClasses, ref, type InterviewState, type NativeContext, type Value } from '@napex/apex-model';

const stateOf = (self: Value): InterviewState => (self as { v: { native: InterviewState } }).v.native;

export const runnerOf = (ctx: NativeContext) => {
  const runner = programOf(ctx).flowRunner();
  if (!runner) throw new NotImplementedError('Flow.Interview in a run given no flows', ctx.loc);
  return runner;
};

export const flowInterviewClasses = defineNativeClasses({
  name: 'apex-classes/flow-interview',
  register(r) {
    r.defineClass('Flow.Interview', {
      namespace: 'System',
      statics: {
        createInterview: {
          params: ['String', 'Map<String,Object>'],
          returns: 'Flow.Interview',
          impl: (ctx, [name = null, inputs = null]) => {
            const text = name === null ? null : ctx.toString(name);
            const state = text === null ? undefined : runnerOf(ctx).newInterview(ctx, text, inputs);
            if (!state) throw new ApexException('System.TypeException', `Invalid type: ${text}`);
            return ref({ type: { name: 'Flow.Interview', args: [] }, fields: new Map(), native: state });
          },
        },
      },
      instance: {
        start: { params: [], returns: 'void', impl: (ctx, self) => runnerOf(ctx).startInterview(ctx, stateOf(self)) },
        getVariableValue: {
          params: ['String'],
          returns: 'Object',
          impl: (ctx, self, [name = null]): Value => {
            const outputs = stateOf(self).outputs;
            if (!outputs) throw new ApexException('System.FlowException', 'Interview not started');
            return name === null ? null : outputs.get(ctx.toString(name).toLowerCase()) ?? null;
          },
        },
      },
    });
  },
});
