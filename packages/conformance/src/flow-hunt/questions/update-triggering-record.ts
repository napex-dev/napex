// Update Records on the triggering record with conditions (#176).
import { ask, on } from '../ask.ts';

const savedNote = (more: string) => `Contact c = new Contact(LastName = 'x', Title = F${more}); try { insert c; } catch (Exception e) { Hq_T.say('threw ' + Hq_T.err(e)); } Hq_T.say(Hq_T.show([SELECT LastName, Department, Description FROM Contact WHERE Title = :F]));`;
for (const when of ['RecordBeforeSave', 'RecordAfterSave'] as const) for (const [n, logic, filters] of [
  ['one', 'and', [['Department', 'EqualTo', 'yes']]], ['or', 'or', [['Department', 'EqualTo', 'yes'], ['Department', 'EqualTo', 'maybe']]], ['custom', '1 AND NOT 2', [['Department', 'IsNull', false], ['Department', 'EqualTo', 'no']]],
] as const) {
  const name = `${when.slice(6)}_${n}`;
  ask(176, name, [on('Contact', when, ['Title', `Hq_176_${name}`], 'Do'), { recordUpdates: [{ name: 'Do', inputReference: '$Record', filterLogic: logic, filters: filters.map(([field, operator, value]) => ({ field, operator, value })), inputAssignments: [{ field: 'Description', value: 'updated' }] }] }],
    { yes: savedNote(", Department = 'yes'"), no: savedNote(", Department = 'no'"), maybe: savedNote(", Department = 'maybe'"), nothing: savedNote('') });
}
