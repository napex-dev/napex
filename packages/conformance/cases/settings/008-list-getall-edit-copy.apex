insert new Sb_List__c(Name = 'one', Note__c = 'first');
Map<String, Sb_List__c> all = Sb_List__c.getAll();
all.get('one').Note__c = 'edited';
System.debug('edit: ' + Sb_List__c.getAll().get('one').Note__c);
System.debug('id set: ' + (Sb_List__c.getAll().get('one').Id != null));
delete [SELECT Id FROM Sb_List__c];
System.debug('after delete: ' + Sb_List__c.getAll().size());
