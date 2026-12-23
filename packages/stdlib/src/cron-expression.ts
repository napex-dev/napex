// What System.schedule refuses in a cron expression (cases tests/Tst_Schedule, Tst_CronInvalid).

import { ApexException, NotImplementedError, type NativeContext } from '@napex/plugin-api';

/** Checks a cron expression as far as the recorded cases go (tests/Tst_Schedule, Tst_CronInvalid); anything else is a gap. */
export function checkCron(ctx: NativeContext, cron: string): void {
  const fields = cron.trim() === '' ? [] : cron.trim().split(/\s+/);
  fields.slice(0, 3).forEach((f) => {
    if (!/^[0-9*,/-]+$/.test(f)) throw new ApexException('System.StringException', `Illegal characters for this position: '${f.toUpperCase()}'`);
  });
  if (fields.length < 6) throw new ApexException('System.StringException', 'Unexpected end of expression.');
  const number = (f: string) => (/^\d+$/.test(f) ? Number(f) : undefined);
  if ((number(fields[1]!) ?? 0) > 59 || (number(fields[0]!) ?? 0) > 59) throw new ApexException('System.StringException', 'Minute and Second values must be between 0 and 59');
  if ((number(fields[2]!) ?? 0) > 23) throw new ApexException('System.StringException', 'Hour values must be between 0 and 23');
  const [dom, dow] = [fields[3], fields[5]];
  if (dom === '?' && dow === '?') throw new ApexException('System.StringException', "'?' can only be specified for Day-of-Month -OR- Day-of-Week.");
  if (dom !== undefined && dow !== undefined && dom !== '?' && dow !== '?') {
    throw new ApexException('System.StringException', 'Support for specifying both a day-of-week AND a day-of-month parameter is not implemented.');
  }
  const ok = (f: string) => /^[0-9A-Za-z*?,/#-]+$/.test(f);
  if (!fields.every(ok)) throw new NotImplementedError(`the cron expression '${cron}'`, ctx.loc);
}
