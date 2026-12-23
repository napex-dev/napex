// Web service callouts: the WebServiceMock interface, Test.setMock(WebServiceMock.class, mock) and WebServiceCallout.invoke, as the Apex that WSDL2Apex generates makes them (cases tests/Tst_WebServiceMock).
// Only a callout answered by a mock in a test is known; one outside a test, or after DML, is a Gap.

import { ApexException, NotImplementedError, definePlugin, string, type NativeContext, type Value } from '@napex/plugin-api';
import { calloutState } from './callouts.ts';

const KEY = {};
const state = (ctx: NativeContext): { mock: Value | undefined } => ctx.runState(KEY, () => ({ mock: undefined as Value | undefined }));

/** Test.setMock(WebServiceMock.class, mock): an object of another kind is refused; null is silent. */
export function setWebServiceMock(ctx: NativeContext, mock: Value): void {
  if (mock && !ctx.instanceOf(mock, 'WebServiceMock')) {
    const err = new ApexException('System.TypeException', "Mock object doesn't implement the supplied interface");
    err.systemCode = true;
    throw err;
  }
  state(ctx).mock = mock ?? null;
}

/** The info array WSDL2Apex passes: endpoint, SOAP action, request name, request namespace, response namespace, response name, response type. */
const INFO_LENGTH = 7;

export const webServiceCalloutPlugin = definePlugin({
  name: 'stdlib/web-service-callout',
  register(r) {
    r.defineClass('WebServiceMock', { namespace: 'System' });
    r.defineClass('WebServiceCallout', {
      namespace: 'System',
      statics: {
        invoke: {
          params: ['Object', 'Object', 'Map<String,Object>', 'List<String>'],
          returns: 'void',
          impl: (ctx, [stub, request, response, info]) => {
            if (response === null || response === undefined) throw new ApexException('System.NullPointerException', 'Argument 3 cannot be null');
            if (info === null || info === undefined) throw new NotImplementedError('WebServiceCallout.invoke with a null info array', ctx.loc);
            if (!ctx.runningTest()) throw new NotImplementedError('a web service callout outside a test', ctx.loc);
            const length = (ctx.call(info, 'size', []) as { v: number }).v;
            if (length !== INFO_LENGTH) throw new ApexException('System.TypeException', `Invalid info with length ${length}`);
            const mock = state(ctx).mock;
            if (mock === undefined) {
              // The test result carries the bare message, no type and no stack (cases tests/Tst_WebServiceMock).
              const refused = new ApexException('System.TypeException', 'Methods defined as TestMethod do not support Web service callouts');
              refused.bareInTestResult = true;
              throw refused;
            }
            if (mock === null) throw new NotImplementedError('a web service callout after Test.setMock(WebServiceMock.class, null)', ctx.loc);
            const callouts = calloutState(ctx);
            if (callouts.pendingDml || callouts.savepoint) throw new NotImplementedError('a web service callout after DML or a savepoint', ctx.loc);
            if (callouts.refusal) throw new NotImplementedError('a web service callout in a job that may not call out', ctx.loc);
            callouts.counts[callouts.counts.length - 1]!++;
            const at = (i: number): Value => ctx.call(info, 'get', [{ t: 'Integer', v: i }]) ?? string('');
            // The mock is given every entry but the third (recorded: the array 'ep', 'sa', 'rq', 'rqns', 'ns', 'rn', type arrives as endpoint, soapAction, requestName 'rqns', responseNS, responseName, responseType).
            ctx.call(mock, 'doInvoke', [stub ?? null, request ?? null, response, at(0), at(1), at(3), at(4), at(5), at(6)]);
            return null;
          },
        },
      },
    });
  },
});
