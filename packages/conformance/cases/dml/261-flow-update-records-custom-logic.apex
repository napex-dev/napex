// Update Records with filters, filterLogic '1 AND (2 OR 3)' (Mode__c = ult, Name = a, Name = b) and an input assignment. Sb_Upd_Logic (Mode__c 'updlogic') sets Note__c to upd on the matches.
insert new List<Sb_Flow__c>{
    new Sb_Flow__c(Name = 'a', Mode__c = 'ult', Note__c = 'orig'), new Sb_Flow__c(Name = 'b', Mode__c = 'ult', Note__c = 'orig'), new Sb_Flow__c(Name = 'c', Mode__c = 'ult', Note__c = 'orig'),
    new Sb_Flow__c(Name = 'b', Mode__c = 'other', Note__c = 'orig'), new Sb_Flow__c(Name = 'a', Mode__c = 'other', Note__c = 'orig')
};
insert new Sb_Flow__c(Name = 'run', Mode__c = 'updlogic');
for (Sb_Flow__c r : [SELECT Name, Mode__c, Note__c FROM Sb_Flow__c WHERE Mode__c IN ('ult', 'other') ORDER BY Mode__c, Name]) System.debug(r.Mode__c + '/' + r.Name + ' ' + r.Note__c);
