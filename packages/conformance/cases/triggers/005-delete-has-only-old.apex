List<Sb_Trig__c> rows = new List<Sb_Trig__c>{ new Sb_Trig__c(Code__c = 'A'), new Sb_Trig__c(Code__c = 'B') };
insert rows;
delete rows;
System.debug([SELECT COUNT() FROM Sb_Trig__c]);
