// What the retry of a flow's Create after one failed interview counts: the triggers that run again, DML statements and rows.
List<Sb_Flow__c> rows = new List<Sb_Flow__c>{
    new Sb_Flow__c(Name = 'cnt1', Mode__c = 'rev_bulkfail', Note__c = 'ok1'),
    new Sb_Flow__c(Name = 'cnt2', Mode__c = 'rev_bulkfail', Note__c = 'this note is much longer than the forty characters of Mode'),
    new Sb_Flow__c(Name = 'cnt3', Mode__c = 'rev_bulkfail', Note__c = 'ok3')
};
for (Database.SaveResult r : Database.insert(rows, false)) System.debug(r.isSuccess());
System.debug('statements ' + Limits.getDmlStatements() + ' rows ' + Limits.getDmlRows());
for (String s : Dml_FlowCount.seen) System.debug(s);
