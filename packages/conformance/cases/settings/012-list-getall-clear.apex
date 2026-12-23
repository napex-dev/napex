insert new Sb_List__c(Name = 'one', Note__c = 'first');
Map<String, Sb_List__c> all = Sb_List__c.getAll();
try { all.clear(); System.debug('clear ok: ' + all.size()); } catch (Exception e) { System.debug('clear: ' + e.getTypeName() + ': ' + e.getMessage()); }
System.debug('after clear: ' + Sb_List__c.getAll().size());
delete [SELECT Id FROM Sb_List__c];
