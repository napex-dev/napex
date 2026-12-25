import { describe, expect, it } from 'vitest';
import { fakeHost } from '../../../test/fake-host.ts';
import { convertLeads, type LeadRequest } from './index.ts';

const request = (stated: Partial<LeadRequest> = {}): LeadRequest => ({
  leadId: '00Q000000000001AAA', convertedStatus: 'Closed - Converted', accountId: null, contactId: null, opportunityId: null, opportunityName: null, doNotCreateOpportunity: false, ownerId: null, ...stated,
});

describe('a lead conversion', () => {
  it('refuses a lead the org does not have, per row or for the whole call', () => {
    const { host } = fakeHost([]);
    expect(convertLeads(host, [request()], false)[0]!.errors.map((e) => e.code)).toEqual(['INVALID_CROSS_REFERENCE_KEY']);
    expect(() => convertLeads(host, [request()], true)).toThrow('ConvertLead failed. First exception on row 0; first error: INVALID_CROSS_REFERENCE_KEY, valid leadId is required: []');
  });
});
