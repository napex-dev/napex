// Dates and times in conditions (#178).
import { ask, assign, cond, formula, item, on, ref, test, v } from '../ask.ts';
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

const answered = (name: string, object: string, field: string, left: string, operator: string, right: string, kind: string) => [
  on(object, 'RecordBeforeSave', [field, `Hq_178_${name}`], 'D', { recordTriggerType: kind }),
  { decisions: [{ name: 'D', defaultConnector: 'No', defaultConnectorLabel: 'n', rules: [{ name: 'R', conditionLogic: 'and', conditions: [cond(left, operator, ref(right))], connector: 'Yes' }] }] },
  assign('Yes', [item('$Record.Description', 'yes')]), assign('No', [item('$Record.Description', 'no')]),
];
const changed = (first: string, second: string) => `Contact c = new Contact(LastName = 'x', Title = F, Birthdate = ${first}); insert c; c.Birthdate = ${second}; update c; Hq_T.say([SELECT Description FROM Contact WHERE Id = :c.Id].Description);`;
const priorRuns = {
  later: changed(D10, `${D10}.addDays(1)`), earlier: changed(D10, `${D10}.addDays(-1)`), same: changed(D10, D10), toNull: changed(D10, 'null'), fromNull: changed('null', D10), bothNull: changed('null', 'null'),
  inserted: `Contact c = new Contact(LastName = 'x', Title = F, Birthdate = ${D10}); insert c; Hq_T.say([SELECT Description FROM Contact WHERE Id = :c.Id].Description); Contact e = new Contact(LastName = 'y', Title = F); insert e; Hq_T.say([SELECT Description FROM Contact WHERE Id = :e.Id].Description);`,
  several: `List<Contact> cs = new List<Contact>{new Contact(LastName = 'a', Title = F, Birthdate = ${D10}), new Contact(LastName = 'b', Title = F, Birthdate = ${D10}), new Contact(LastName = 'c', Title = F)}; insert cs; cs[0].Birthdate = ${D10}.addDays(1); update cs; for (Contact k : [SELECT Description FROM Contact WHERE Title = :F ORDER BY LastName]) Hq_T.say(k.Description);`,
};
for (const op of ['NotEqualTo', 'EqualTo', 'GreaterThan', 'LessThanOrEqualTo'])
  for (const [side, left, right] of [['now_left', '$Record.Birthdate', '$Record__Prior.Birthdate'], ['prior_left', '$Record__Prior.Birthdate', '$Record.Birthdate']])
    for (const kind of op === 'NotEqualTo' ? ['Update', 'CreateAndUpdate'] : ['Update'])
      ask(178, `Prior_${op}_${side}_${kind}`, answered(`Prior_${op}_${side}_${kind}`, 'Contact', 'Title', left!, op, right!, kind), priorRuns);
const bounced = (when: string) => `Contact c = new Contact(LastName = 'x', Title = F, EmailBouncedDate = ${when}); insert c; Hq_T.say([SELECT Description FROM Contact WHERE Id = :c.Id].Description);`;
const nowRuns = { past: bounced('System.now().addDays(-2)'), aMinuteAgo: bounced('System.now().addMinutes(-1)'), now: bounced('System.now()'), inAMinute: bounced('System.now().addMinutes(1)'), future: bounced('System.now().addDays(2)'), nothing: bounced('null') };
for (const op of ['GreaterThanOrEqualTo', 'LessThan', 'NotEqualTo', 'EqualTo']) {
  ask(178, `Field_${op}_now`, answered(`Field_${op}_now`, 'Contact', 'Title', '$Record.EmailBouncedDate', op, '$Flow.CurrentDateTime', 'Create'), nowRuns);
  ask(178, `Now_${op}_field`, answered(`Now_${op}_field`, 'Contact', 'Title', '$Flow.CurrentDateTime', op, '$Record.EmailBouncedDate', 'Create'), nowRuns);
}
const closing = (first: string, second: string) => `Opportunity o = new Opportunity(Name = 'o', StageName = 'Prospecting', CloseDate = ${first}, NextStep = F); insert o; o.CloseDate = ${second}; update o; Hq_T.say([SELECT Description FROM Opportunity WHERE Id = :o.Id].Description);`;
for (const [n, right] of [['prior', '$Record__Prior.CloseDate'], ['today', '$Flow.CurrentDate']])
  ask(178, `Opportunity_${n}`, answered(`Opportunity_${n}`, 'Opportunity', 'NextStep', '$Record.CloseDate', 'NotEqualTo', right!, 'Update'), { changed: closing(D10, `${D10}.addDays(1)`), same: closing(D10, D10), toToday: closing(D10, 'System.today()') });

const ordered = ['GreaterThan', 'LessThan', 'GreaterThanOrEqualTo', 'LessThanOrEqualTo'];
const J = 'Date.newInstance(2026, 7, 15)', JT = 'Datetime.newInstanceGmt(2026, 7, 15, 0, 0, 0)';
const summer = [v('vDay', 'Date'), v('vAt', 'DateTime'), v('vNum', 'Number', { scale: 2 }), v('vMoney', 'Currency', { scale: 2 }), v('vText', 'String')];
const zone = 'Hq_T.say(UserInfo.getTimeZone().toString());';
for (const op of compare) {
  ask(178, `Zone_${op}`, [...summer, ...test([cond('vAt', op, ref('vDay'))])], {
    midnight: go(`'vDay' => ${J}, 'vAt' => ${JT}`, 'vOut', zone),
    oneBefore: go(`'vDay' => ${J}, 'vAt' => ${JT}.addSeconds(-1)`),
    oneAfter: go(`'vDay' => ${J}, 'vAt' => ${JT}.addSeconds(1)`),
  });
  ask(178, `Numbers_${op}`, [...summer, ...test([cond('vNum', op, ref('vMoney'))])], {
    under: go("'vNum' => -5, 'vMoney' => 0"), over: go("'vNum' => 7.5, 'vMoney' => 7"), leftNull: go("'vMoney' => -100"), rightNull: go("'vNum' => -100"), bothNull: go(),
  });
  ask(178, `NumberLit_${op}`, [...summer, ...test([cond('vNum', op, -3)])], { nothing: go(), same: go("'vNum' => -3"), over: go("'vNum' => 0") });
}
for (const op of ['IsNull', 'IsBlank'])
  ask(178, `Zone_${op}`, [...summer, ...test([cond('vAt', op, false)])], { filled: go(`'vAt' => ${JT}`), nothing: go() });
ask(178, 'Text_GreaterThan_null', [...summer, ...test([cond('vDay', 'GreaterThan', ref('vText'))])], { both: go(), day: go(`'vDay' => ${J}`) });
ask(178, 'Formula_date', [...summer, formula('fDue', 'Date', '{!vDay} + 10'), ...test([cond('fDue', 'LessThanOrEqualTo', ref('$Flow.CurrentDate'))])], {
  past: go("'vDay' => System.today().addDays(-30)"), edge: go("'vDay' => System.today().addDays(-10)"), future: go("'vDay' => System.today()"), nothing: go(),
});
ask(178, 'Now_after_apex', [...summer, ...test([cond('$Flow.CurrentDateTime', 'GreaterThan', ref('vAt'))])], { now: go("'vAt' => System.now()"), later: go("'vAt' => System.now().addHours(1)") });

const decided = (object: string, field: string, name: string, conditions: object[], trigger: 'RecordBeforeSave' | 'RecordAfterSave', kind: string, out: string) => [
  on(object, trigger, [field, `Hq_178_${name}`], 'D', { recordTriggerType: kind }),
  { decisions: [{ name: 'D', defaultConnector: 'No', defaultConnectorLabel: 'n', rules: [{ name: 'R', conditionLogic: 'and', conditions, connector: 'Yes' }] }] },
  assign('Yes', [item(out, 'yes')]), assign('No', [item(out, 'no')]),
];
const due = (day: string) => `Task t = new Task(Subject = F, ActivityDate = ${day}); insert t; Hq_T.say([SELECT Description FROM Task WHERE Id = :t.Id].Description);`;
for (const op of ordered)
  ask(178, `Task_${op}`, decided('Task', 'Subject', `Task_${op}`, [cond('$Record.ActivityDate', op, ref('$Flow.CurrentDate'))], 'RecordBeforeSave', 'Create', '$Record.Description'), {
    yesterday: due('System.today().addDays(-1)'), today: due('System.today()'), tomorrow: due('System.today().addDays(1)'), nothing: due('null'),
  });
const sized = (employees: string, revenue: string) => `Account a = new Account(Name = 'z', Site = F, NumberOfEmployees = ${employees}, AnnualRevenue = ${revenue}); insert a; Hq_T.say([SELECT Description FROM Account WHERE Id = :a.Id].Description);`;
for (const op of ordered)
  ask(178, `Account_${op}`, decided('Account', 'Site', `Account_${op}`, [cond('$Record.NumberOfEmployees', op, ref('$Record.AnnualRevenue'))], 'RecordBeforeSave', 'Create', '$Record.Description'), {
    under: sized('3', '4'), leftNull: sized('null', '0'), rightNull: sized('0', 'null'), bothNull: sized('null', 'null'),
  });
const starting = (first: string, second: string) => `Event e = new Event(Subject = F, ActivityDateTime = ${first}, DurationInMinutes = 5); insert e; Hq_T.say([SELECT Description FROM Event WHERE Id = :e.Id].Description); e.ActivityDateTime = ${second}; update e; Hq_T.say([SELECT Description FROM Event WHERE Id = :e.Id].Description);`;
for (const op of ['NotEqualTo', 'LessThan'])
  ask(178, `Event_${op}_prior`, decided('Event', 'Subject', `Event_${op}_prior`, [cond('$Record__Prior.ActivityDateTime', op, ref('$Record.ActivityDateTime'))], 'RecordBeforeSave', 'CreateAndUpdate', '$Record.Description'), {
    later: starting(JT, `${JT}.addSeconds(1)`), same: starting(JT, JT),
  });
const made = (day: string) => `Opportunity o = new Opportunity(Name = 'o', StageName = 'Prospecting', NextStep = F, CloseDate = ${day}); insert o; Hq_T.say([SELECT Description FROM Opportunity WHERE Id = :o.Id].Description);`;
for (const op of ['GreaterThan', 'LessThan'])
  ask(178, `Created_${op}`, decided('Opportunity', 'NextStep', `Created_${op}`, [cond('$Record.CloseDate', op, ref('$Record.CreatedDate'))], 'RecordAfterSave', 'Create', '$Record.Description'), {
    yesterday: made('System.today().addDays(-1)'), today: made('System.today()'), tomorrow: made('System.today().addDays(1)'),
  });
