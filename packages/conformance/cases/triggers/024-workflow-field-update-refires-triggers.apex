// An object whose source has an active workflow rule (Code__c = 'WF' sets Note__c). The rule runs after the after triggers and its field update fires the update triggers once more.
Trg_Handler.mode = 'flags';
Sb_Trig__c wf = new Sb_Trig__c(Code__c = 'WF', Note__c = 'mine');
insert wf;
System.debug('1 runs=' + Trg_Handler.runs + ' note=' + wf.Note__c);
System.debug('2 stored note=' + [SELECT Note__c FROM Sb_Trig__c WHERE Id = :wf.Id].Note__c);
Trg_Handler.runs = 0;
wf.Note__c = 'changed again';
update wf;
System.debug('3 runs=' + Trg_Handler.runs + ' note=' + wf.Note__c);
System.debug('4 stored note=' + [SELECT Note__c FROM Sb_Trig__c WHERE Id = :wf.Id].Note__c);
Trg_Handler.runs = 0;
Sb_Trig__c plain = new Sb_Trig__c(Code__c = 'NOPE', Note__c = 'mine');
insert plain;
System.debug('5 no rule match: runs=' + Trg_Handler.runs + ' stored note=' + [SELECT Note__c FROM Sb_Trig__c WHERE Id = :plain.Id].Note__c);
