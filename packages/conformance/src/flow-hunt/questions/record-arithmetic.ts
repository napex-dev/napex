// Add and subtract on $Record (#254).
import { ask, assign, item, on } from '../ask.ts';
import { D10 } from '../fixtures.ts';

for (const when of ['RecordBeforeSave', 'RecordAfterSave'] as const) for (const op of ['Add', 'Subtract']) for (const [n, object, gate, field, value] of [['Number', 'Sb_Flow__c', 'Mode__c', 'Score__c', 1.255], ['Whole', 'Account', 'Site', 'NumberOfEmployees', 2], ['Money', 'Account', 'Site', 'AnnualRevenue', 1.255], ['Day', 'Contact', 'Title', 'Birthdate', 3], ['Text', 'Contact', 'Title', 'Department', 'z']] as const) {
  const name = `${n}_${op}_${when === 'RecordBeforeSave' ? 'before' : 'after'}`, full = `Hq_254_${name}`;
  if (full.length > 40) throw new Error(full);
  const need = object === 'Contact' ? "LastName = 'x', " : object === 'Account' ? "Name = 'x', " : '';
  const given = { Number: '10', Whole: '10', Money: '10', Day: D10, Text: "'a'" }[n];
  const say = (x: string) => `${object} r = new ${object}(${need}${gate} = F, ${field} = ${x}); insert r; Hq_T.say(Hq_T.show([SELECT ${field} FROM ${object} WHERE Id = :r.Id].${field}));`;
  ask(254, name, [on(object, when, [gate, full], 'A'), assign('A', [item(`$Record.${field}`, value, op)], when === 'RecordAfterSave' ? 'Save' : undefined), ...(when === 'RecordAfterSave' ? [{ recordUpdates: [{ name: 'Save', inputReference: '$Record' }] }] : [])], { filled: say(given), nothing: say('null') });
}
