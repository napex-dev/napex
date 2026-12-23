// Compound fields (case sobjects/113): System.Address and System.Location, the value of an address field such as BillingAddress, built from its component fields.

import { ApexException, NotImplementedError, definePlugin, double, findField, string, type ApexObject, type NativeContext, type SObjectDescribe, type Value } from '@napex/plugin-api';
import { identityMethods } from './identity.ts';

/** An Address's parts, by the component field suffix: `Billing` + `City`. */
type AddressState = Record<(typeof PARTS)[number], Value>;

const PARTS = ['Street', 'City', 'State', 'StateCode', 'PostalCode', 'Country', 'CountryCode', 'Latitude', 'Longitude', 'GeocodeAccuracy'] as const;

/** The parts String.valueOf prints, in its order: getters by name, no coordinates (case sobjects/113). */
const PRINTED = ['City', 'Country', 'CountryCode', 'GeocodeAccuracy', 'PostalCode', 'State', 'StateCode', 'Street'] as const;

/** The parts JSON.serialize writes, in its order: no state or country codes (case sobjects/113). */
const SERIALIZED = ['City', 'Country', 'GeocodeAccuracy', 'Latitude', 'Longitude', 'PostalCode', 'State', 'Street'] as const;

const stateOf = (self: Value): AddressState => (self as { v: { native: AddressState } }).v.native;

/**
 * An address field's value from its component fields (`BillingAddress` from
 * `BillingStreet`, `BillingCity`...): null when every component is null.
 */
export function addressValue(ctx: NativeContext, d: SObjectDescribe, field: string, stored: (name: string) => Value): Value {
  const prefix = field.replace(/Address$/i, '');
  const state = {} as AddressState;
  let any = false;
  for (const part of PARTS) {
    const f = findField(d, prefix + part);
    const v = f ? stored(f.name) : null;
    state[part] = v;
    if (v !== null) any = true;
  }
  return any ? ctx.newObject({ name: 'System.Address', args: [] }, state) : null;
}

/** Whether a value is an Address. */
export function isAddress(v: Value): boolean {
  return v?.t === 'Ref' && (v.v as { type?: { name?: string } }).type?.name === 'System.Address';
}

/** The JSON members of an Address, in the org's order. */
export function addressMembers(self: Value): [string, Value][] {
  const s = stateOf(self);
  return SERIALIZED.map((p) => [p[0]!.toLowerCase() + p.slice(1), s[p]]);
}

/** A refusal the org makes of a Location's arguments: an UnexpectedException no catch block takes (cases sobjects/116-119). */
function refused(message: string): ApexException {
  const e = new ApexException('System.UnexpectedException', message);
  e.uncatchable = true;
  return e;
}

const numberOf = (v: Value): number => (v === null ? NaN : v.t === 'Decimal' ? Number(v.v.toString()) : Number((v as { v: number | bigint }).v));

/** Location.newInstance: the coordinates as Doubles, a latitude within -90 to 90 and a longitude within -180 to 180. */
function newLocation(ctx: NativeContext, lat: Value, lng: Value): Value {
  if (lat === null) throw refused('Latitude value is missing ');
  if (lng === null) throw new NotImplementedError('Location.newInstance with a null longitude', ctx.loc);
  const [la, lo] = [numberOf(lat), numberOf(lng)];
  if (la < -90 || la > 90) throw refused('Latitude outside valid range.  Should be between -90 and 90.');
  if (lo < -180 || lo > 180) throw refused('Longitude outside valid range. Should be between -180 and 180.');
  return ctx.newObject({ name: 'System.Location', args: [] }, { Latitude: double(la), Longitude: double(lo) });
}

/** The great-circle (haversine) distance of two Locations, in the radii the org uses: 6371.009 km, 3958.761 mi (case sobjects/115). null when one is an Address without coordinates (cases sobjects/183, 192). */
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

/** Whether a value is a plain Location (not an Address, which carries its own parts). */
export const isLocation = (v: Value): boolean => v?.t === 'Ref' && (v.v as { type?: { name?: string } }).type?.name === 'System.Location';

/** The JSON members of a Location, in the org's order. */
export const locationMembers = (self: Value): [string, Value][] => [['latitude', stateOf(self).Latitude], ['longitude', stateOf(self).Longitude]];

/** Each getter as a read-only property (case sobjects/183). */
const properties = (parts: readonly (typeof PARTS)[number][]) =>
  Object.fromEntries(parts.map((part) => [part, { type: part === 'Latitude' || part === 'Longitude' ? 'Double' : 'String', get: (self: ApexObject): Value => (self.native as AddressState)[part] }]));

const getter = (part: (typeof PARTS)[number], returns: string) => ({ params: [], returns, impl: (_: NativeContext, self: Value) => stateOf(self)[part] });

export const addressPlugin = definePlugin({
  name: 'stdlib/address',
  register(r) {
    // A compound field's value, or Location.newInstance (case sobjects/115).
    // Named with its namespace, as the org prints it: `Location` alone is the object's name (case types/194).
    r.defineClass('System.Location', {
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
      aliases: ['Address'],
      superclass: 'System.Location',
      exactConstructors: true,
      constructors: [],
      getters: properties(PARTS),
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
