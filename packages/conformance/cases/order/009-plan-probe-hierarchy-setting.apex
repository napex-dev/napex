// variant: default
// standard: systemValidation, beforeSaveFlows, beforeTriggers, customValidation, duplicateRules, write, afterTriggers, assignmentRules, autoResponseRules, workflowRules, escalationRules, processes, afterSaveFlows, entitlements, parentSave, criteriaBasedSharing, commit, postCommit
// PLAN PROBE for a hierarchy custom setting insert (Sb_Hier__c). A custom setting takes no trigger, validation rule, flow or duplicate rule, so the probe is what the row
// carries (owner, audit fields), the DML statements, and what a second row for the same owner, in one list or in two, leaves behind.
List<String> out = new List<String>();
Id me = UserInfo.getUserId();
Id org = UserInfo.getOrganizationId();
delete [SELECT Id FROM Sb_Hier__c];
Integer s0 = Limits.getDmlStatements();
Sb_Hier__c a = new Sb_Hier__c(Note__c = 'first');
insert a;
out.add('1 insert: statements=' + (Limits.getDmlStatements() - s0) + ', in memory owner null ' + (a.SetupOwnerId == null) + ' id ' + (a.Id != null));
Sb_Hier__c stored = [SELECT SetupOwnerId, Name, CreatedById, LastModifiedById, CreatedDate, LastModifiedDate, SystemModstamp FROM Sb_Hier__c WHERE Id = :a.Id];
out.add('1 row: owner is org ' + (stored.SetupOwnerId == org) + ', name is the first 15 characters of the Id ' + (stored.Name == String.valueOf(a.Id).left(15)) + ', created by me ' + (stored.CreatedById == me) + ', modified by me ' + (stored.LastModifiedById == me)
    + ', created=modified ' + (stored.CreatedDate == stored.LastModifiedDate) + ', modstamp=modified ' + (stored.SystemModstamp == stored.LastModifiedDate));
s0 = Limits.getDmlStatements();
Database.SaveResult second = Database.insert(new Sb_Hier__c(Note__c = 'second'), false);
out.add('2 second row for the org: success=' + second.isSuccess() + ' ' + (second.isSuccess() ? '' : second.getErrors()[0].getStatusCode() + ' | ' + second.getErrors()[0].getMessage().replaceAll('a[0-9A-Za-z]{17}', '<id>')) + ', statements=' + (Limits.getDmlStatements() - s0) + ', rows ' + [SELECT COUNT() FROM Sb_Hier__c]);
delete [SELECT Id FROM Sb_Hier__c];
List<Database.SaveResult> twice = Database.insert(new List<Sb_Hier__c>{ new Sb_Hier__c(Note__c = 'x'), new Sb_Hier__c(Note__c = 'y') }, false);
out.add('3 two rows in one list: ' + twice[0].isSuccess() + ' ' + twice[1].isSuccess() + ' ' + (twice[1].isSuccess() ? '' : twice[1].getErrors()[0].getStatusCode() + ' | ' + twice[1].getErrors()[0].getMessage().replace(org, '<org>')) + ', rows ' + [SELECT COUNT() FROM Sb_Hier__c]);
delete [SELECT Id FROM Sb_Hier__c];
Sb_Hier__c mine = new Sb_Hier__c(SetupOwnerId = me, Note__c = 'mine');
insert mine;
out.add('4 owner is a user: owner me ' + ([SELECT SetupOwnerId FROM Sb_Hier__c WHERE Id = :mine.Id].SetupOwnerId == me) + ', rows ' + [SELECT COUNT() FROM Sb_Hier__c]);
delete [SELECT Id FROM Sb_Hier__c];
Sb_Hier__c named = new Sb_Hier__c(SetupOwnerId = me, Name = 'given', Note__c = 'named');
insert named;
out.add('5 a row that sets Name: ' + [SELECT Name FROM Sb_Hier__c WHERE Id = :named.Id].Name);
delete [SELECT Id FROM Sb_Hier__c];
for (String s : out) System.debug(s);
