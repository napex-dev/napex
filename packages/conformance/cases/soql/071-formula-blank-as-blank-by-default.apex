Sb_Parent__c p = new Sb_Parent__c(Name = 'P');
insert p;
insert new Sb_Child__c(Parent__c = p.Id);
Sb_Child__c c = [SELECT Doubled__c FROM Sb_Child__c];
System.debug(c.Doubled__c);
System.debug(c);
