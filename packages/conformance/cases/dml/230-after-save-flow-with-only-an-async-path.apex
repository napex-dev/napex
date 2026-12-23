// Sb_Rev_Async_Only (Sb_Flow__c, Mode rev_asynconly): an after-save flow whose start has no connector of its own, only a Run Asynchronously path that makes a Task.
// What does the save do, and what is there to read at the end of the script?
List<String> out = new List<String>();
Integer d0 = Limits.getDmlStatements();
insert new Sb_Flow__c(Name = 'only', Mode__c = 'rev_asynconly');
out.add('A dml ' + (Limits.getDmlStatements() - d0) + ', queueable jobs ' + Limits.getQueueableJobs());
out.add('B tasks ' + [SELECT COUNT() FROM Task WHERE Subject = 'asynconly:only']);
out.add('C row ' + [SELECT COUNT() FROM Sb_Flow__c WHERE Name = 'only']);
for (String s : out) System.debug(s);
