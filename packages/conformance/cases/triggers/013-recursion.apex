Trg_Handler.mode = 'recurse';
insert new Sb_Trig__c(Code__c = 'A');
System.debug(Trg_Handler.runs);
System.debug([SELECT COUNT() FROM Sb_Trig__c]);
