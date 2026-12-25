// Web service callouts: WebServiceMock, Test.setMock and WebServiceCallout.invoke; only a mocked callout in a test is known.
import { callOutToWebService, answeringWebServiceMock, setWebServiceCalloutMock } from '@napex/org/records';
import { orgRun } from '../apex-host/index.ts';
import { ApexException, NotImplementedError, defineNativeClasses, string, type NativeContext, type Value } from '@napex/apex-model';


export function setWebServiceMock(ctx: NativeContext, mock: Value): void {
  if (mock && !ctx.instanceOf(mock, 'WebServiceMock')) {
    const err = new ApexException('System.TypeException', "Mock object doesn't implement the supplied interface");
    err.systemCode = true;
    throw err;
  }
  setWebServiceCalloutMock(orgRun(ctx), mock ?? null);
}

const INFO_LENGTH = 7;

export const webServiceCalloutClasses = defineNativeClasses({
  name: 'apex-classes/web-service-callout',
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
            const mock = answeringWebServiceMock(orgRun(ctx), ctx.loc);
            callOutToWebService(orgRun(ctx), ctx.loc);
            const at = (i: number): Value => ctx.call(info, 'get', [{ t: 'Integer', v: i }]) ?? string('');
            ctx.call(mock, 'doInvoke', [stub ?? null, request ?? null, response, at(0), at(1), at(3), at(4), at(5), at(6)]);
            return null;
          },
        },
      },
    });
  },
});
