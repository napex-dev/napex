// What the parent variable holds: stale after a child insert until re-queried, not queried, inserted, cloned, serialized.
Sb_Parent__c p = new Sb_Parent__c(Name = 'rollup127');
insert p;
System.debug('inserted variable Total ' + p.Total__c);
System.debug('inserted variable Children ' + p.Children__c);
System.debug('inserted variable has field ' + p.isSet('Total__c'));
Sb_Parent__c q = [SELECT Id, Total__c, Children__c FROM Sb_Parent__c WHERE Id = :p.Id];
System.debug('queried empty ' + q.Total__c + ' ' + q.Children__c);
insert new Sb_Child__c(Parent__c = p.Id, Amount__c = 8);
System.debug('queried variable after child insert ' + q.Total__c + ' ' + q.Children__c);
System.debug('inserted variable after child insert ' + p.Total__c + ' ' + p.Children__c);
Sb_Parent__c q2 = [SELECT Id, Total__c, Children__c FROM Sb_Parent__c WHERE Id = :p.Id];
System.debug('re-queried ' + q2.Total__c + ' ' + q2.Children__c);
System.debug('earlier variable still ' + q.Total__c + ' ' + q.Children__c);
// Not selected: the field is not on the row.
Sb_Parent__c bare = [SELECT Id FROM Sb_Parent__c WHERE Id = :p.Id];
try {
  System.debug(bare.Total__c);
} catch (Exception e) {
  System.debug(e.getTypeName() + ': ' + e.getMessage());
}
System.debug('bare isSet ' + bare.isSet('Total__c'));
// What an update of the stale variable does to the roll-up it holds, and to the stored total.
q.Name = 'rollup127 renamed';
update q;
System.debug('after update of stale variable ' + q.Total__c + ' ' + q.Children__c);
System.debug([SELECT Total__c, Children__c FROM Sb_Parent__c WHERE Id = :p.Id]);
// Reading with get(), the field map, clone, serialize.
System.debug('get ' + q2.get('Total__c') + ' ' + q2.get('Children__c'));
System.debug('getPopulatedFieldsAsMap ' + q2.getPopulatedFieldsAsMap().get('Total__c'));
Sb_Parent__c copy = q2.clone(false, true, false, false);
System.debug('clone ' + copy.Total__c + ' ' + copy.Children__c);
System.debug(JSON.serialize(q2));
Sb_Parent__c fromJson = (Sb_Parent__c) JSON.deserialize('{"attributes":{"type":"Sb_Parent__c"},"Id":"' + p.Id + '","Total__c":99,"Children__c":3}', Sb_Parent__c.class);
System.debug('deserialized ' + fromJson.Total__c + ' ' + fromJson.Children__c);
// A write to a roll-up is a compile error; the dynamic put is refused at run time.
try {
  bare.put('Total__c', 5);
  System.debug('put accepted ' + bare.get('Total__c'));
} catch (Exception e) {
  System.debug(e.getTypeName() + ': ' + e.getMessage());
}
delete p;
