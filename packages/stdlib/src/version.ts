// System.Version (cases version/*): major.minor with an optional patch. Constructor ranges, compareTo as a difference, and the org's hashCode.

import { ApexException, boolean, definePlugin, integer, nullArgumentAt, string, type ApexObject, type NativeContext, type Value } from '@napex/plugin-api';

interface VersionState {
  major: number;
  minor: number;
  patch: number | null;
}

const state = (v: Value): VersionState => (v as { v: ApexObject }).v.native as VersionState;

const outOfRange = (what: string) => new ApexException('System.InvalidParameterValueException', `${what} is null or out of range (>= 0)`);

/** A component: a null argument is a NullPointerException, a negative one an InvalidParameterValueException (cases version/002). */
function component(v: Value | undefined, position: number, what: string): number {
  if (v === null || v === undefined) throw nullArgumentAt(position);
  const n = (v as { v: number }).v;
  if (n < 0) throw outOfRange(what);
  return n;
}

/** The difference of two versions: major, then minor, then patch when both have one (cases version/003). */
function compare(a: VersionState, b: VersionState): number {
  if (a.major !== b.major) return a.major - b.major;
  if (a.minor !== b.minor) return a.minor - b.minor;
  if (a.patch !== null && b.patch !== null) return a.patch - b.patch;
  return 0;
}

/** 17, then each component as `h * 37 + c`, then one more `* 37`: a version without a patch has one step fewer (cases version/003). */
function hash(s: VersionState): number {
  let h = Math.imul(17, 37) + s.major;
  h = Math.imul(h, 37) + s.minor;
  if (s.patch !== null) h = Math.imul(h, 37) + s.patch;
  return Math.imul(h, 37);
}

const other = (v: Value | undefined): VersionState | undefined => {
  if (v === null || v === undefined || v.t !== 'Ref') return undefined;
  const o = v.v;
  return o.type.name.toLowerCase().endsWith('version') ? (o.native as VersionState | undefined) : undefined;
};

export const versionPlugin = definePlugin({
  name: 'stdlib/version',
  register(r) {
    r.defineClass('Version', {
      namespace: 'System',
      noInequality: true,
      constructors: [
        {
          params: ['Integer', 'Integer'],
          impl: (_ctx, self, a) => {
            self.native = { major: component(a[0], 1, 'Major version number'), minor: component(a[1], 2, 'Minor version number'), patch: null } satisfies VersionState;
          },
        },
        {
          params: ['Integer', 'Integer', 'Integer'],
          impl: (_ctx, self, a) => {
            const major = component(a[0], 1, 'Major version number');
            const minor = component(a[1], 2, 'Minor version number');
            // A null patch is out of range, not a NullPointerException (case version/002).
            if (a[2] === null || a[2] === undefined) throw outOfRange('Patch number');
            self.native = { major, minor, patch: component(a[2], 3, 'Patch number') } satisfies VersionState;
          },
        },
      ],
      instance: {
        major: { params: [], returns: 'Integer', impl: (_c, self) => integer(state(self).major) },
        minor: { params: [], returns: 'Integer', impl: (_c, self) => integer(state(self).minor) },
        patch: { params: [], returns: 'Integer', impl: (_c, self) => (state(self).patch === null ? null : integer(state(self).patch!)) },
        compareTo: {
          params: ['Version'],
          returns: 'Integer',
          impl: (_c, self, a) => {
            const o = other(a[0]);
            if (!o) throw nullArgumentAt(1);
            return integer(compare(state(self), o));
          },
        },
        equals: { params: ['Object'], returns: 'Boolean', impl: (_c, self, a) => boolean(other(a[0]) !== undefined && compare(state(self), other(a[0])!) === 0) },
        hashCode: { params: [], returns: 'Integer', impl: (_c, self) => integer(hash(state(self))) },
        toString: {
          params: [],
          returns: 'String',
          impl: (_c: NativeContext, self: Value) => {
            const s = state(self);
            return string(`${s.major}.${s.minor}${s.patch === null ? '' : `.${s.patch}`}`);
          },
        },
      },
    });
  },
});
