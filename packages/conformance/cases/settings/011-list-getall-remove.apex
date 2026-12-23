insert new Sb_List__c(Name = 'one', Note__c = 'first');
Map<String, Sb_List__c> all = Sb_List__c.getAll();
try { all.remove('one'); System.debug('remove ok: ' + all.size()); } catch (Exception e) { System.debug('remove: ' + e.getTypeName() + ': ' + e.getMessage()); }
System.debug('still: ' + Sb_List__c.getAll().size());
delete [SELECT Id FROM Sb_List__c];
