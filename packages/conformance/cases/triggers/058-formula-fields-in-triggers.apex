// What a trigger sees of a record's formula fields (same-record and through a lookup), before and after insert and update.
Sb_Parent__c p = new Sb_Parent__c(Name = 'P', Score__c = 4);
insert p;
Sb_Formula__c f = new Sb_Formula__c(Note__c = 'probe ab', Parent__c = p.Id, Amount__c = 5);
System.debug('--- insert');
insert f;
System.debug('--- update');
f.Note__c = 'probe cd';
update f;
System.debug('--- update, parent changes');
p.Score__c = 7;
update p;
f.Amount__c = 6;
update f;
