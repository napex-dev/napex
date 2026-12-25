// System.TimeZone (cases timezone/*): a Java time zone id. An id the org does not know is GMT. Offsets come from the IANA rules the Date classes use.

import { ApexException, NotImplementedError, defineNativeClasses, integer, nowMs, string, temporalOf, zeroPad as pad, type ApexObject, type NativeContext, type Value, unsupportedInJson } from '@napex/apex-model';
import { identityMethods } from '../identity.ts';
import { offsetAt } from './date-zones.ts';

interface ZoneState {
  id: string;
  rule: { zone: string } | { fixed: number };
}

const state = (v: Value): ZoneState => (v as { v: ApexObject }).v.native as ZoneState;

const gmtOffset = (minutes: number) => `GMT${minutes < 0 ? '-' : '+'}${pad(Math.floor(Math.abs(minutes) / 60))}:${pad(Math.abs(minutes) % 60)}`;

const SHORT_IDS: Record<string, { zone: string }> = {
  PST: { zone: 'America/Los_Angeles' },
  CET: { zone: 'Europe/Paris' },
};
const FIXED_SHORT_IDS: Record<string, number> = { EST: -300 };

const CUSTOM = /^GMT([+-])(\d{1,2})(?::?(\d{2}))?$/;

function ianaKnown(id: string): boolean {
  if (!/^[A-Z][A-Za-z0-9_+-]*(\/[A-Z][A-Za-z0-9_+-]*)*$/.test(id)) return false;
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: id });
    return true;
  } catch {
    return false;
  }
}

function zoneFor(id: string): ZoneState {
  const custom = CUSTOM.exec(id);
  if (custom) {
    const hours = Number(custom[2]);
    const minutes = Number(custom[3] ?? 0);
    if (hours > 23 || minutes > 59) return { id: 'GMT', rule: { fixed: 0 } };
    const total = (custom[1] === '-' ? -1 : 1) * (hours * 60 + minutes);
    return { id: gmtOffset(total), rule: { fixed: total } };
  }
  if (id === 'GMT') return { id, rule: { fixed: 0 } };
  if (SHORT_IDS[id]) return { id, rule: SHORT_IDS[id]! };
  if (id in FIXED_SHORT_IDS) return { id, rule: { fixed: FIXED_SHORT_IDS[id]! } };
  if (/^[A-Z]{3,4}$/.test(id) && id !== 'UTC') throw new NotImplementedError(`TimeZone.getTimeZone('${id}'): a Java short id the recordings do not show`);
  if (ianaKnown(id)) return { id, rule: { zone: id } };
  return { id: 'GMT', rule: { fixed: 0 } };
}

const offsetMs = (z: ZoneState, ms: number): number => ('fixed' in z.rule ? z.rule.fixed * 60_000 : offsetAt(z.rule.zone, ms));

function displayName(z: ZoneState): string {
  const now = nowMs();
  const minutes = offsetMs(z, now) / 60_000;
  const long = 'zone' in z.rule ? new Intl.DateTimeFormat('en-US', { timeZone: z.rule.zone, timeZoneName: 'long' }).formatToParts(now).find((p) => p.type === 'timeZoneName')?.value : undefined;
  if (z.id === 'GMT') return `(GMT+00:00) Greenwich Mean Time (GMT)`;
  if (long === undefined) throw new NotImplementedError(`TimeZone.getDisplayName() of ${z.id}: the org names a custom offset by the running user's zone`);
  return `(${gmtOffset(minutes)}) ${long} (${z.id})`;
}

export function timeZoneValue(ctx: NativeContext, id: string): Value {
  return ctx.newObject({ name: 'TimeZone', args: [] }, zoneFor(id));
}

export const timeZoneClasses = defineNativeClasses({
  name: 'apex-values/timezone',
  register(r) {
    r.defineClass('TimeZone', {
      json: unsupportedInJson('Type unsupported in JSON: sun.util.calendar.ZoneInfo'),
      namespace: 'System',
      statics: {
        getTimeZone: {
          params: ['String'],
          returns: 'TimeZone',
          impl: (ctx, a) => {
            if (a[0] === null || a[0] === undefined) throw new ApexException('System.NullPointerException', 'Script-thrown exception');
            return timeZoneValue(ctx, (a[0] as { v: string }).v);
          },
        },
      },
      instance: {
        getID: { params: [], returns: 'String', impl: (_c, self) => string(state(self).id) },
        toString: { params: [], returns: 'String', impl: (_c: NativeContext, self: Value) => string(state(self).id) },
        ...identityMethods,
        getDisplayName: { params: [], returns: 'String', impl: (_c, self) => string(displayName(state(self))) },
        getOffset: {
          params: ['Datetime'],
          returns: 'Integer',
          impl: (_c, self, a) => {
            const t = a[0] === null || a[0] === undefined ? undefined : temporalOf(a[0]);
            if (!t) throw new ApexException('System.NullPointerException', 'Null argument for TimeZone.getOffset()');
            return integer(offsetMs(state(self), t.key));
          },
        },
      },
    });
  },
});
