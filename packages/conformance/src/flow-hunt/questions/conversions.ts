// A value written to a field of another type (#183).
import { ask, assign, item, rec, ref, start, v } from '../ask.ts';
import { go, D10 } from '../fixtures.ts';

const from: Record<string, [string, Record<string, string>]> = {
  String: ['String', { word: "'abc'", number: "'12.5'", whole: "'12'", date: "'2026-03-10'", yes: "'true'", nothing: 'null' }],
  Number: ['Number', { half: '12.5', whole: '12', big: '12345678.9', small: '0.004', negative: '-2.5', nothing: 'null' }],
  Currency: ['Currency', { half: '12.5', whole: '12', nothing: 'null' }],
  Date: ['Date', { day: D10, nothing: 'null' }],
  DateTime: ['DateTime', { moment: 'Datetime.newInstanceGmt(2026, 3, 10, 5, 6, 7)', nothing: 'null' }],
  Boolean: ['Boolean', { yes: 'true', no: 'false', nothing: 'null' }],
  Picklist: ['Picklist', { value: "'Banking'", nothing: 'null' }],
  Multipicklist: ['Multipicklist', { value: "'a;b'", nothing: 'null' }],
};
const to: [string, string][] = [['Contact', 'Description'], ['Contact', 'LastName'], ['Contact', 'Birthdate'], ['Contact', 'DoNotCall'], ['Contact', 'Email'], ['Contact', 'AccountId'], ['Account', 'NumberOfEmployees'], ['Account', 'AnnualRevenue'], ['Account', 'Industry'], ['Account', 'Phone'], ['Account', 'Website'], ['Opportunity', 'Probability'], ['Sb_UiData__c', 'Stamp__c'], ['Sb_UiData__c', 'Tags__c'], ['Sb_UiData__c', 'Ratio__c']];
for (const [type, [dataType, values]] of Object.entries(from)) for (const [object, field] of to)
  ask(183, `${type}_${field.replace('__c', '')}`, [v('vIn', dataType, dataType === 'Number' || dataType === 'Currency' ? { scale: 3 } : {}), rec('vRow', object), start('A'), assign('A', [item(`vRow.${field}`, ref('vIn'))])],
    Object.fromEntries(Object.entries(values).map(([k, value]) => [k, go(`'vIn' => ${value}, 'vRow' => new ${object}()`, 'vRow')])));
