// Callouts of a live org: refused, or answered by a mock class of the project (docs/explanation/design/preview.md).

import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { openProject } from '@napex/project';
import { openLiveOrg, type CallOutcome, type LiveOrg } from '@napex/project/live';

const root = mkdtempSync(join(tmpdir(), 'napex-live-mock-'));
afterAll(() => rmSync(root, { recursive: true, force: true }));

function write(path: string, text: string): void {
  mkdirSync(dirname(join(root, path)), { recursive: true });
  writeFileSync(join(root, path), text);
}

const RATES = `public class Rates {
  @AuraEnabled public static String get() { return send(); }
  @AuraEnabled public static List<String> twice() { return new List<String>{ send(), send() }; }
  @AuraEnabled public static String afterDml() { insert new Account(Name = 'x'); return send(); }
  @AuraEnabled public static void later() { System.enqueueJob(new Fetch()); }
  public static String send() {
    HttpRequest r = new HttpRequest(); r.setEndpoint('https://example.com'); r.setMethod('GET');
    return new Http().send(r).getBody();
  }
}`;
const MOCK = `@IsTest
public class RatesMock implements HttpCalloutMock {
  static Integer sent = 0;
  public HttpResponse respond(HttpRequest request) {
    HttpResponse res = new HttpResponse(); res.setStatusCode(200); res.setBody(request.getMethod() + ' ' + (++sent)); return res;
  }
}`;

write('sfdx-project.json', JSON.stringify({ packageDirectories: [{ path: 'force-app' }] }));
write('force-app/classes/Rates.cls', RATES);
write('force-app/classes/Fetch.cls', `public class Fetch implements Queueable, Database.AllowsCallouts { public void execute(QueueableContext c) { insert new Account(Name = Rates.send()); } }`);
write(
  'force-app/classes/OtherTest.cls',
  `@IsTest private class OtherTest {
    private class Inner implements System.HttpCalloutMock { public HttpResponse respond(HttpRequest q) { HttpResponse r = new HttpResponse(); r.setBody('inner'); return r; } }
    class NeedsArgument implements HttpCalloutMock { NeedsArgument(String s) {} public HttpResponse respond(HttpRequest q) { return null; } }
    abstract class Base implements HttpCalloutMock {}
  }`,
);

let org: LiveOrg;
beforeEach(() => {
  write('force-app/classes/RatesMock.cls', MOCK);
  org = openLiveOrg(() => openProject(root), { seed: () => [] });
});

const call = (method: string): CallOutcome => org.call({ className: 'Rates', method, args: {}, wire: false }).outcome;

describe('callouts', () => {
  it('lists the mock classes that can be made without arguments', () => {
    expect(org.calloutMocks()).toEqual(['OtherTest.Inner', 'RatesMock']);
  });

  it('are refused without a mock, and the message says how to name one', () => {
    expect(call('get')).toEqual({ kind: 'gap', message: expect.stringContaining('--callout-mock <Class>') });
  });

  it('are answered by the named mock, whose statics live as long as the transaction', () => {
    expect(org.setCalloutMock('ratesmock')).toBeUndefined();
    expect(call('twice')).toEqual({ kind: 'result', value: ['GET 1', 'GET 2'] });
    expect(call('get')).toEqual({ kind: 'result', value: 'GET 1' });
  });

  it('are answered in an async job', () => {
    org.setCalloutMock('RatesMock');
    call('later');
    expect(org.runJobs().map((j) => j.outcome)).toEqual([{ kind: 'result', value: null }]);
    expect(org.records('Account').records.map((r) => r.name)).toEqual(['GET 1']);
  });

  it('are answered in a queued job by the mock of the call that queued it', () => {
    org.setCalloutMock('RatesMock');
    call('later');
    org.setCalloutMock('OtherTest.Inner');
    expect(org.runJobs().map((j) => j.outcome)).toEqual([{ kind: 'result', value: null }]);
    expect(org.records('Account').records.map((r) => r.name)).toEqual(['GET 1']);
  });

  it('are refused after DML, as in a test', () => {
    org.setCalloutMock('RatesMock');
    expect(call('afterDml')).toMatchObject({ kind: 'error', error: { body: { message: expect.stringContaining('uncommitted work pending') } } });
  });

  it('are answered by an inner class too, and by none when the mock is taken away', () => {
    org.setCalloutMock('OtherTest.Inner');
    expect(call('get')).toEqual({ kind: 'result', value: 'inner' });
    org.setCalloutMock(undefined);
    expect(call('get').kind).toBe('gap');
  });

  it('refuses a class that cannot answer', () => {
    for (const name of ['Nope', 'Rates', 'OtherTest.NeedsArgument']) expect(org.setCalloutMock(name)).toEqual({ refused: expect.stringContaining(name) });
  });

  it('keeps the mock across reload and reset', () => {
    org.setCalloutMock('RatesMock');
    org.reload();
    org.reset();
    expect(call('get')).toEqual({ kind: 'result', value: 'GET 1' });
  });

  it('says so when an edit removes the mock class', () => {
    org.setCalloutMock('RatesMock');
    rmSync(join(root, 'force-app/classes/RatesMock.cls'));
    org.reload();
    expect(call('get')).toEqual({ kind: 'gap', message: expect.stringContaining('RatesMock') });
    write('force-app/classes/RatesMock.cls', MOCK);
    org.reload();
    expect(call('get')).toEqual({ kind: 'result', value: 'GET 1' });
  });
});
