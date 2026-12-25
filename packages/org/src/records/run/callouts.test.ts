import { describe, expect, it } from 'vitest';
import { answeringMock, callOut, calloutsMade, createOrgRun, markDml } from '../index.ts';
import { fakeOrgHost } from '../../../test/org-host.ts';

const run = () => createOrgRun(fakeOrgHost());
const loc = { file: 'T.cls', line: 1, col: 1 };

describe('a callout', () => {
  it('is counted, and refused while the transaction has uncommitted work', () => {
    const org = run();
    callOut(org, loc);
    markDml(org);
    expect(() => callOut(org, loc)).toThrow('You have uncommitted work pending');
    expect(calloutsMade(org)).toBe(1);
  });
});

describe('what answers a callout', () => {
  it('is nothing outside a test without a named mock, and no request goes without an endpoint', () => {
    const at = { test: false, live: false };
    expect(() => answeringMock(run(), at, null, loc)).toThrow('Endpoint can not be null');
    expect(() => answeringMock(run(), at, 'callout:x', loc)).toThrow('a callout outside a test');
  });
});
