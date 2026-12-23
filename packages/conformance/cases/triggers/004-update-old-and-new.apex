Sb_Trig__c r = new Sb_Trig__c(Code__c = 'A', Count__c = 1, Note__c = 'first');
insert r;
// Trigger.new holds the whole record, not only the fields this update sets.
update new Sb_Trig__c(Id = r.Id, Count__c = 2);
Trg_Handler.mode = 'note';
update r;
System.debug(r.Note__c);
System.debug([SELECT Count__c, Note__c FROM Sb_Trig__c WHERE Id = :r.Id]);
