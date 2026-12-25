// Compound fields (case sobjects/113): System.Address and System.Location, the value of an address field such as BillingAddress, built from its component fields.

import { ApexException, NotImplementedError, defineNativeClasses, double, ref, string, type ApexObject, type NativeContext, type Value } from '@napex/apex-model';
import { identityMethods } from './identity.ts';

type AddressState = Record<(typeof ADDRESS_PARTS)[number], Value>;

export const ADDRESS_PARTS = ['Street', 'City', 'State', 'StateCode', 'PostalCode', 'Country', 'CountryCode', 'Latitude', 'Longitude', 'GeocodeAccuracy'] as const;

const PRINTED = ['City', 'Country', 'CountryCode', 'GeocodeAccuracy', 'PostalCode', 'State', 'StateCode', 'Street'] as const;

const SERIALIZED = ['City', 'Country', 'GeocodeAccuracy', 'Latitude', 'Longitude', 'PostalCode', 'State', 'Street'] as const;

const stateOf = (self: Value): AddressState => (self as { v: { native: AddressState } }).v.native;

export function addressOf(ctx: Pick<NativeContext, 'newObject'>, parts: Record<(typeof ADDRESS_PARTS)[number], Value>): Value {
  return ADDRESS_PARTS.some((part) => parts[part] !== null) ? ctx.newObject({ name: 'System.Address', args: [] }, parts) : null;
}

export function isAddress(v: Value): boolean {
  return v?.t === 'Ref' && (v.v as { type?: { name?: string } }).type?.name === 'System.Address';
}

export function addressMembers(self: Value): [string, Value][] {
  const s = stateOf(self);
  return SERIALIZED.map((p) => [p[0]!.toLowerCase() + p.slice(1), s[p]]);
}

function refused(message: string): ApexException {
  const e = new ApexException('System.UnexpectedException', message);
  e.uncatchable = true;
  return e;
}

const numberOf = (v: Value): number => (v === null ? NaN : v.t === 'Decimal' ? Number(v.v.toString()) : Number((v as { v: number | bigint }).v));

function newLocation(ctx: NativeContext, lat: Value, lng: Value): Value {
  if (lat === null) throw refused('Latitude value is missing ');
  if (lng === null) throw new NotImplementedError('Location.newInstance with a null longitude', ctx.loc);
  const [la, lo] = [numberOf(lat), numberOf(lng)];
  if (la < -90 || la > 90) throw refused('Latitude outside valid range.  Should be between -90 and 90.');
  if (lo < -180 || lo > 180) throw refused('Longitude outside valid range. Should be between -180 and 180.');
  return ctx.newObject({ name: 'System.Location', args: [] }, { Latitude: double(la), Longitude: double(lo) });
}

function distance(a: Value, b: Value, unit: Value): Value {
  if (a === null || b === null || unit === null) throw new ApexException('System.NullPointerException', 'Argument cannot be null.');
  const radius = unit.t === 'String' && unit.v.toLowerCase() === 'km' ? 6371.009 : unit.t === 'String' && unit.v.toLowerCase() === 'mi' ? 3958.761 : undefined;
  if (radius === undefined) throw refused('Invalid distance unit specified');
  if ([a, b].some((l) => stateOf(l).Latitude === null || stateOf(l).Longitude === null)) return null;
  const rad = (d: number) => (d * Math.PI) / 180;
  const [la1, lo1, la2, lo2] = [numberOf(stateOf(a).Latitude), numberOf(stateOf(a).Longitude), numberOf(stateOf(b).Latitude), numberOf(stateOf(b).Longitude)];
  const h = Math.sin(rad(la2 - la1) / 2) ** 2 + Math.cos(rad(la1)) * Math.cos(rad(la2)) * Math.sin(rad(lo2 - lo1) / 2) ** 2;
  return double(2 * radius * Math.asin(Math.sqrt(h)));
}


const locationMembers = (self: Value): [string, Value][] => [['latitude', stateOf(self).Latitude], ['longitude', stateOf(self).Longitude]];

const properties = (parts: readonly (typeof ADDRESS_PARTS)[number][]) =>
  Object.fromEntries(parts.map((part) => [part, { type: part === 'Latitude' || part === 'Longitude' ? 'Double' : 'String', get: (self: ApexObject): Value => (self.native as AddressState)[part] }]));

const getter = (part: (typeof ADDRESS_PARTS)[number], returns: string) => ({ params: [], returns, impl: (_: NativeContext, self: Value) => stateOf(self)[part] });

export const addressClasses = defineNativeClasses({
  name: 'apex-values/address',
  register(r) {
    r.defineClass('System.Location', {
      json: (_, self) => ({ members: locationMembers(ref(self)) }),
      aliases: ['Location'],
      exactConstructors: true,
      constructors: [],
      statics: {
        newInstance: ['Double', 'Decimal'].map((type) => ({ params: [type, type], returns: 'System.Location', impl: (ctx: NativeContext, [lat, lng]: Value[]) => newLocation(ctx, lat ?? null, lng ?? null) })),
        getDistance: { params: ['System.Location', 'System.Location', 'String'], returns: 'Double', impl: (_: NativeContext, [a, b, unit]: Value[]) => distance(a ?? null, b ?? null, unit ?? null) },
      },
      documentedMethods: ['getDistance', 'getLatitude', 'getLongitude', 'newInstance'],
      getters: properties(['Latitude', 'Longitude']),
      instance: {
        ...identityMethods,
        getDistance: {
          params: ['System.Location', 'String'],
          returns: 'Double',
          impl: (_: NativeContext, self: Value, [to, unit]: Value[]) => {
            const missing = [to, unit].findIndex((v) => v == null);
            if (missing >= 0) throw new ApexException('System.NullPointerException', `Argument ${missing + 1} cannot be null`);
            return distance(self, to!, unit!);
          },
        },
        getLatitude: getter('Latitude', 'Double'),
        getLongitude: getter('Longitude', 'Double'),
        toString: {
          params: [],
          returns: 'String',
          impl: (ctx: NativeContext, self: Value) => string(`System.Location[getLatitude=${ctx.toString(stateOf(self).Latitude)};getLongitude=${ctx.toString(stateOf(self).Longitude)};]`),
        },
      },
    });
    r.defineClass('System.Address', {
      json: (_, self) => ({ members: addressMembers(ref(self)) }),
      aliases: ['Address'],
      superclass: 'System.Location',
      exactConstructors: true,
      constructors: [],
      getters: properties(ADDRESS_PARTS),
      instance: {
        getStreet: getter('Street', 'String'),
        getCity: getter('City', 'String'),
        getState: getter('State', 'String'),
        getStateCode: getter('StateCode', 'String'),
        getPostalCode: getter('PostalCode', 'String'),
        getCountry: getter('Country', 'String'),
        getCountryCode: getter('CountryCode', 'String'),
        getGeocodeAccuracy: getter('GeocodeAccuracy', 'String'),
        toString: {
          params: [],
          returns: 'String',
          impl: (ctx: NativeContext, self: Value) => {
            const s = stateOf(self);
            return string(`System.Address[${PRINTED.map((p) => `get${p}=${s[p] === null ? 'null' : ctx.toString(s[p])};`).join('')}]`);
          },
        },
      },
    });
  },
});
