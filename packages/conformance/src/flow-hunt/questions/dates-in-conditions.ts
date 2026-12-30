// Dates and times in conditions (#178).
import { ask, assign, cond, item, on, ref, test, v } from '../ask.ts';
import { go, D10, T10 } from '../fixtures.ts';

const moments: Record<string, unknown> = { date: ref('vDay2'), datetime: ref('vAt2'), dateLit: { dateValue: '2026-03-10' }, datetimeLit: { dateTimeValue: '2026-03-10T00:00:00.000Z' }, today: ref('$Flow.CurrentDate'), now: ref('$Flow.CurrentDateTime') };
const compare = ['EqualTo', 'NotEqualTo', 'GreaterThan', 'LessThan', 'GreaterThanOrEqualTo', 'LessThanOrEqualTo'];
const days = [v('vDay', 'Date'), v('vAt', 'DateTime'), v('vDay2', 'Date'), v('vAt2', 'DateTime')];
for (const left of ['vDay', 'vAt'])
  for (const [right, value] of Object.entries(moments))
    for (const op of compare)
      ask(178, `${left}_${op}_${right}`, [...days, ...test([cond(left, op, value)])], right === 'today' || right === 'now' ? {
        before: go("'vDay' => System.today().addDays(-2), 'vAt' => System.now().addDays(-2)"),
        today: go("'vDay' => System.today(), 'vAt' => System.now()"),
        nothing: go(),
      } : {
        before: go(`'vDay' => ${D10}.addDays(-1), 'vAt' => ${T10}.addDays(-1), 'vDay2' => ${D10}, 'vAt2' => ${T10}`),
        same: go(`'vDay' => ${D10}, 'vAt' => ${T10}, 'vDay2' => ${D10}, 'vAt2' => ${T10}`),
        later: go(`'vDay' => ${D10}, 'vAt' => ${T10}.addHours(9), 'vDay2' => ${D10}, 'vAt2' => ${T10}`),
        leftNull: go(`'vDay2' => ${D10}, 'vAt2' => ${T10}`),
        rightNull: go(`'vDay' => ${D10}, 'vAt' => ${T10}`),
        bothNull: go(),
      });
for (const left of ['vDay', 'vAt']) for (const op of ['IsNull', 'IsBlank', 'IsEmpty']) for (const yes of [true, false])
  ask(178, `${left}_${op}_${yes}`, [...days, ...test([cond(left, op, yes)])], { filled: go(`'vDay' => ${D10}, 'vAt' => ${T10}`), nothing: go() });
const entryRow = (day: string) => `Contact c = new Contact(LastName = 'x', Title = F, Birthdate = ${day}); insert c; Hq_T.say('ran = ' + ([SELECT Department FROM Contact WHERE Id = :c.Id].Department));`;
for (const op of [...compare, 'IsNull'])
  ask(178, `Entry_${op}`, [
    on('Contact', 'RecordBeforeSave', ['Title', `Hq_178_Entry_${op}`], 'A', { filters: [{ field: 'Title', operator: 'EqualTo', value: `Hq_178_Entry_${op}` }, { field: 'Birthdate', operator: op, value: op === 'IsNull' ? true : { dateValue: '2026-03-10' } }] }),
    assign('A', [item('$Record.Department', 'yes')]),
  ], { before: entryRow(`${D10}.addDays(-1)`), same: entryRow(D10), after: entryRow(`${D10}.addDays(1)`), nothing: entryRow('null') });
