List<Sb_Trig__c> rows = new List<Sb_Trig__c>{ new Sb_Trig__c(Code__c = 'A', Count__c = 1), new Sb_Trig__c(Code__c = 'B') };
insert rows;
System.debug(Trg_Handler.runs);
System.debug(rows[0].Id != null);
