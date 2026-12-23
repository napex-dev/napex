Trg_Handler.mode = 'flags';
Sb_Trig__c r = new Sb_Trig__c(Code__c = 'A');
insert r;
r.Count__c = 5;
update r;
delete r;
