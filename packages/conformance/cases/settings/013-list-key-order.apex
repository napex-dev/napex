insert new Sb_List__c(Name = 'Zz', Note__c = '1');
insert new Sb_List__c(Name = 'aa', Note__c = '2');
insert new Sb_List__c(Name = 'Mm', Note__c = '3');
Map<String, Sb_List__c> all = Sb_List__c.getAll();
System.debug('keys: ' + all.keySet());
System.debug('values: ' + new List<String>(all.keySet()));
for (String k : all.keySet()) System.debug('k ' + k);
for (Sb_List__c v : all.values()) System.debug('v ' + v.Name);
delete [SELECT Id FROM Sb_List__c];
