// A rule whose action is an email alert, in a test-like run: what the save does, and whether Limits counts the email.
Integer e0 = Limits.getEmailInvocations();
Integer d0 = Limits.getDmlStatements();
Wf_Log.runs = 0;
Sb_Wf__c r = new Sb_Wf__c(Name = 'mail', Code__c = 'MAIL');
insert r;
System.debug('invocations ' + (Limits.getEmailInvocations() - e0));
System.debug('dml ' + (Limits.getDmlStatements() - d0));
System.debug('trigger runs ' + Wf_Log.runs);
List<Sb_Wf__c> many = new List<Sb_Wf__c>();
for (Integer i = 0; i < 3; i++) many.add(new Sb_Wf__c(Name = 'm' + i, Code__c = 'MAIL'));
insert many;
System.debug('three rows: invocations ' + (Limits.getEmailInvocations() - e0));
System.debug('stored ' + [SELECT COUNT() FROM Sb_Wf__c WHERE Code__c = 'MAIL']);
