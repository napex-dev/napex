Trg_Handler.mode = 'note';
Sb_Trig__c r = new Sb_Trig__c(Code__c = 'A', Note__c = 'mine');
insert r;
System.debug(r.Note__c);
System.debug(Trg_Handler.seen[0][0] === r);
System.debug(Trg_Handler.seen[1][0] === r);
System.debug(Trg_Handler.seen[0][0] === Trg_Handler.seen[1][0]);
System.debug([SELECT Note__c FROM Sb_Trig__c WHERE Id = :r.Id].Note__c);
