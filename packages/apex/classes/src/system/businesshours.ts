// BusinessHours (cases dates/121-132, compile/318, 319): add, addGmt, diff, isWithin and nextStartDate, each with its own order of checks.

import { ApexException, boolean, datetimeValue, defineNativeClasses, idFromText, long, temporalOf, type NativeContext, type Value } from '@napex/apex-model';
import { addOpenTime, businessHoursOf, isOpen, nextOpening, openTimeBetween } from '@napex/org/records';
import { orgRun } from '../apex-host/index.ts';

const nullArgument = (message: string): ApexException => new ApexException('System.NullPointerException', message);
const javaNull = (call: string, name: string): ApexException => new ApexException('System.MathException', `Cannot invoke "${call}" because "${name}" is null`);

function idText(id: Value | undefined): string {
  if (id?.t !== 'String') throw nullArgument('Business Hours Id cannot be null');
  return id.v;
}

function instant(value: Value | undefined, refusal: () => ApexException): number {
  const held = temporalOf(value ?? null);
  if (!held) throw refusal();
  return held.key;
}

function milliseconds(value: Value | undefined, refusal: () => ApexException): number {
  if (value?.t !== 'Long' && value?.t !== 'Integer') throw refusal();
  return Number(value.v);
}

const hoursOf = (ctx: NativeContext, id: string) => businessHoursOf(orgRun(ctx), id, ctx.loc);

export const businessHoursClasses = defineNativeClasses({
  name: 'apex-classes/businesshours',
  register(r) {
    r.defineClass('System.BusinessHours', {
      documentedMethods: ['add', 'addGmt', 'diff', 'isWithin', 'nextStartDate'],
      statics: {
        add: [
          {
            params: ['String', 'Datetime', 'Long'],
            returns: 'Datetime',
            impl: (ctx, [id, start, interval]) => {
              const text = idFromText(idText(id));
              const from = instant(start, () => nullArgument('Start date cannot be null'));
              const added = milliseconds(interval, () => nullArgument('Interval cannot be null'));
              return datetimeValue(addOpenTime(hoursOf(ctx, text), from, added));
            },
          },
        ],
        addGmt: [
          {
            params: ['String', 'Datetime', 'Long'],
            returns: 'Datetime',
            impl: (ctx, [id, start, interval]) => {
              const hours = hoursOf(ctx, id?.t === 'String' ? idFromText(id.v) : '');
              const from = instant(start, () => javaNull('java.util.Calendar.clone()', 'startDateCal'));
              const added = milliseconds(interval, () => javaNull('java.lang.Long.longValue()', 'interval'));
              return datetimeValue(addOpenTime(hours, from, added));
            },
          },
        ],
        diff: [
          {
            params: ['String', 'Datetime', 'Datetime'],
            returns: 'Long',
            impl: (ctx, [id, start, end]) => {
              const text = idText(id);
              const from = instant(start, () => nullArgument('Start date cannot be null'));
              const to = instant(end, () => nullArgument('End date cannot be null'));
              return long(BigInt(openTimeBetween(hoursOf(ctx, text), from, to)));
            },
          },
        ],
        isWithin: [
          {
            params: ['String', 'Datetime'],
            returns: 'Boolean',
            impl: (ctx, [id, target]) => {
              const text = idText(id);
              const at = instant(target, () => nullArgument('Target date cannot be null'));
              return boolean(isOpen(hoursOf(ctx, text), at));
            },
          },
        ],
        nextStartDate: [
          {
            params: ['String', 'Datetime'],
            returns: 'Datetime',
            impl: (ctx, [id, target]) => {
              const text = idFromText(idText(id));
              const at = instant(target, () => nullArgument('Target date cannot be null'));
              return datetimeValue(nextOpening(hoursOf(ctx, text), at));
            },
          },
        ],
      },
    });
  },
});
