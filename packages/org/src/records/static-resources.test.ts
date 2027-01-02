import { describe, expect, it } from 'vitest';
import { blobValue, integer, string, type SeedRecord, type SObjectDescribe } from '@napex/apex-model';
import { createOrgRun, staticResourceNamed } from './index.ts';
import { fakeOrgHost } from '../../test/org-host.ts';

const loc = { file: 'T.cls', line: 1, col: 1 };
const fields = ['Id', 'Name', 'NamespacePrefix', 'ContentType'].map((name) => ({ name, type: name === 'Id' ? 'id' : 'string' }));
const describeOf = { name: 'StaticResource', keyPrefix: '081', fields: [...fields, { name: 'Body', type: 'base64' }, { name: 'BodyLength', type: 'int' }] } as unknown as SObjectDescribe;
const resource = (n: number, values: SeedRecord['fields']): SeedRecord => ({ sobject: 'StaticResource', id: `08100000000000${n}AAA`, fields: values });
const named = (name: string) => ({ name: 'Name', value: string(name) });

const run = createOrgRun(
  fakeOrgHost({
    objects: [describeOf],
    orgData: () => [
      resource(1, [named('Rates'), { name: 'ContentType', value: string('text/plain') }, { name: 'Body', value: blobValue(new Uint8Array([255])) }]),
      resource(2, [named('Packaged'), { name: 'NamespacePrefix', value: string('btcdev') }]),
      resource(3, [named('Bare')]),
      resource(4, [named('Empty'), { name: 'Body', value: null }, { name: 'BodyLength', value: integer(0) }]),
    ],
  }),
);
const find = (name: string | null) => staticResourceNamed(run, name, 'a test', loc);

describe('a static resource code names', () => {
  it('is found ignoring case, with its content type and bytes', () => {
    expect(find('rATES').contentType).toBe('text/plain');
    expect(find('rATES').body()).toEqual(new Uint8Array([255]));
  });

  it('has no bytes when its length is 0', () => {
    expect(find('Empty').body()).toEqual(new Uint8Array());
  });

  it('is refused by the system when the org has none of that name', () => {
    expect(() => find('Nope')).toThrow(expect.objectContaining({ type: 'System.NullPointerException', message: 'Static Resource not found: Nope', systemCode: true }));
    expect(() => find(null)).toThrow('Static Resource not found: <null>');
  });

  it('is a Gap when it is of a namespace or has no Body', () => {
    expect(() => find('Packaged')).toThrow('a test of Packaged, a static resource of a namespace');
    expect(() => find('Bare').body()).toThrow('a test of Bare, a static resource without a Body');
  });
});
