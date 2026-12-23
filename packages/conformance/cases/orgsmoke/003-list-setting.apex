insert new Sb_List__c(Name = 'one', Note__c = 'first', Count__c = 1);
System.debug(Sb_List__c.getAll().keySet());
System.debug(Sb_List__c.getInstance('one').Note__c);
System.debug(Sb_List__c.getInstance('missing'));
delete [SELECT Id FROM Sb_List__c];
