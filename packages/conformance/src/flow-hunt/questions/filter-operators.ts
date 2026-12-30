// A multi-select value the picklist does not define (#245), In and Not In on numbers and times (#246).
import { FAULT, ask, assign, item, list, ref, start, v } from '../ask.ts';
import { go } from '../fixtures.ts';

for (const op of ['Contains', 'EqualTo']) ask(245, op, [v('vText', 'String'), v('vCount', 'Number', { scale: 0 }), start('G'), { recordLookups: [{ name: 'G', object: 'Sb_FiltType__c', filterLogic: 'and', filters: [{ field: 'Multi__c', operator: op, value: ref('vText') }], getFirstRecordOnly: false, storeOutputAutomatically: true, connector: 'A' }] }, assign('A', [item('vCount', ref('G'), 'AssignCount')])], {
  heldNow: go("'vText' => 'hqx1'", 'vCount', "insert new Sb_FiltType__c(Name = 'hq', Multi__c = 'hqx1');"), neverHeld: go("'vText' => 'hqx2'", 'vCount', "insert new Sb_FiltType__c(Name = 'hq', Multi__c = 'hqx1');"),
  heldThenDeleted: go("'vText' => 'hqx3'", 'vCount', "Sb_FiltType__c r = new Sb_FiltType__c(Name = 'hq', Multi__c = 'hqx3'); insert r; delete r; insert new Sb_FiltType__c(Name = 'hq', Multi__c = 'hqx1');"),
  hardDeleted: go("'vText' => 'hqx4'", 'vCount', "Sb_FiltType__c r = new Sb_FiltType__c(Name = 'hq', Multi__c = 'hqx4'); insert r; delete r; Database.emptyRecycleBin(r); insert new Sb_FiltType__c(Name = 'hq', Multi__c = 'hqx1');"),
  rolledBack: go("'vText' => 'hqx5'", 'vCount', "Savepoint sp = Database.setSavepoint(); insert new Sb_FiltType__c(Name = 'hq', Multi__c = 'hqx5'); Database.rollback(sp); insert new Sb_FiltType__c(Name = 'hq', Multi__c = 'hqx1');"),
  twoOneUnknown: go("'vText' => 'hqx1;hqx6'", 'vCount', "insert new Sb_FiltType__c(Name = 'hq', Multi__c = 'hqx1');"), nothing: go('', 'vCount', "insert new Sb_FiltType__c(Name = 'hq', Multi__c = 'hqx1'); insert new Sb_FiltType__c(Name = 'hq2');"),
});

for (const [n, object, field, type, insertRows, one] of [
  ['Whole', 'Account', 'NumberOfEmployees', 'Number', "insert new List<Account>{new Account(Name = 'hq1', NumberOfEmployees = 1), new Account(Name = 'hq2', NumberOfEmployees = 2), new Account(Name = 'hq3')};", 'new List<Decimal>{1, 5}'],
  ['Percent', 'Sb_UiData__c', 'Ratio__c', 'Number', "insert new List<Sb_UiData__c>{new Sb_UiData__c(Name = 'hq1', Ratio__c = 1), new Sb_UiData__c(Name = 'hq2', Ratio__c = 2), new Sb_UiData__c(Name = 'hq3')};", 'new List<Decimal>{1, 5}'],
  ['Time', 'Sb_UiData__c', 'At__c', 'Time', "insert new List<Sb_UiData__c>{new Sb_UiData__c(Name = 'hq1', At__c = Time.newInstance(1, 0, 0, 0)), new Sb_UiData__c(Name = 'hq2', At__c = Time.newInstance(2, 0, 0, 0)), new Sb_UiData__c(Name = 'hq3')};", 'new List<Time>{Time.newInstance(1, 0, 0, 0)}'],
] as const) for (const op of ['In', 'NotIn'])
  ask(246, `${n}_${op}`, [list('vList', type, type === 'Number' ? { scale: 2 } : {}), v('vOut', 'String'), v('vMsg', 'String'), start('G'), { recordLookups: [{ name: 'G', object, filterLogic: 'and', filters: [{ field, operator: op, value: ref('vList') }], sortField: 'Name', sortOrder: 'Asc', getFirstRecordOnly: false, storeOutputAutomatically: true, connector: 'L', faultConnector: 'Fault' }], loops: [{ name: 'L', collectionReference: 'G', iterationOrder: 'Asc', nextValueConnector: 'In' }] }, assign('In', [item('vOut', ref('L.Name'), 'Add')], 'L'), FAULT()], {
    match: go(`'vList' => ${one}`, 'vOut,vMsg', insertRows), empty: go(`'vList' => new List<${type === 'Time' ? 'Time' : 'Decimal'}>()`, 'vOut,vMsg', insertRows), onlyNull: go(`'vList' => new List<${type === 'Time' ? 'Time' : 'Decimal'}>{null}`, 'vOut,vMsg', insertRows), nothing: go('', 'vOut,vMsg', insertRows),
    ...(type === 'Number' && { fraction: go("'vList' => new List<Decimal>{1.5, 2.0}", 'vOut,vMsg', insertRows) }),
  });
