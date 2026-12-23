Trg_Handler.mode = 'child';
insert new List<Sb_Trig__c>{ new Sb_Trig__c(Code__c = 'A'), new Sb_Trig__c(Code__c = 'B') };
for (Sb_Parent__c p : [SELECT Name FROM Sb_Parent__c ORDER BY Name]) System.debug(p.Name);
