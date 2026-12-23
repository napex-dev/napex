Sb_Trig__c a = new Sb_Trig__c(Code__c = 'A');
insert a;
a.Count__c = 7;
upsert new List<Sb_Trig__c>{ new Sb_Trig__c(Code__c = 'B'), a, new Sb_Trig__c(Code__c = 'C') };
System.debug([SELECT COUNT() FROM Sb_Trig__c]);
