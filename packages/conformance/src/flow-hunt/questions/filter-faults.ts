// What a filter that faults does and costs, caught and not (#247, with #184).
import { FAULT, ask, assign, item, list, ref, start, v } from '../ask.ts';
import { go } from '../fixtures.ts';

for (const [op, value, name] of [['In', ref('vList'), 'In'], ['NotIn', ref('vList'), 'NotIn'], ['Contains', ref('vText'), 'Contains'], ['StartsWith', ref('vText'), 'Starts'], ['EndsWith', ref('vText'), 'Ends'], ['EqualTo', ref('vText'), 'Equal']] as const)
  for (const caught of [true, false])
    for (const field of ['Area__c', 'Link__c'])
      ask(247, `${name}_${field === 'Area__c' ? 'Area' : 'Link'}_${caught ? 'caught' : 'bare'}`, [
        list('vList', 'String'), v('vText', 'String'), v('vMsg', 'String'), v('vOut', 'String'), start('G'),
        { recordLookups: [{ name: 'G', object: 'Sb_FiltType__c', filterLogic: 'and', filters: [{ field, operator: op, value }], getFirstRecordOnly: true, storeOutputAutomatically: true, connector: 'After', ...(caught && { faultConnector: 'Fault' }) }] },
        assign('After', [item('vOut', 'after')]), ...(caught ? [FAULT()] : []),
      ], {
        text: go("'vList' => new List<String>{'abc'}, 'vText' => 'abc'", 'vOut,vMsg'),
        nothing: go("'vList' => new List<String>{null}, 'vText' => null", 'vOut,vMsg'),
        ...(name === 'In' || name === 'NotIn' ? { empty: go("'vList' => new List<String>()", 'vOut,vMsg') } : { blank: go("'vText' => ''", 'vOut,vMsg') }),
      });
ask(247, 'Two_faults', [
  v('vText', 'String'), v('vMsg', 'String'), v('vOut', 'String'), start('G'),
  { recordLookups: [
    { name: 'G', object: 'Sb_FiltType__c', filterLogic: 'and', filters: [{ field: 'Area__c', operator: 'Contains', value: ref('vText') }], getFirstRecordOnly: true, storeOutputAutomatically: true, connector: 'G2', faultConnector: 'G2' },
    { name: 'G2', object: 'Sb_FiltType__c', filterLogic: 'and', filters: [{ field: 'Link__c', operator: 'Contains', value: ref('vText') }], getFirstRecordOnly: true, storeOutputAutomatically: true, connector: 'After', faultConnector: 'Fault' }] },
  assign('After', [item('vOut', 'after')]), FAULT(),
], { both: go("'vText' => null", 'vOut,vMsg'), neither: go("'vText' => 'a'", 'vOut,vMsg') });
