// variant: default
// standard: systemValidation, beforeSaveFlows, beforeTriggers, customValidation, duplicateRules, write, afterTriggers, assignmentRules, autoResponseRules, workflowRules, escalationRules, processes, afterSaveFlows, entitlements, parentSave, criteriaBasedSharing, commit, postCommit
// PLAN PROBE TEMPLATE. Pins what the org runs when it saves one record of one object. It is recorded for Sb_Probe__c, a custom object, so the
// plan it pins is the standard plan. To pin the plan of another object (or of a record the platform creates), copy this case and change:
//   1. the object: `Sb_Probe__c` below and its fields (Code__c: the duplicate rule's key, Marker__c: the value "refuse" fails a validation rule, Note__c);
//   2. the metadata the object needs in packages/conformance/org/main: a trigger (classes/Ord_ProbeTrg.trigger, on the object, every event), a validation rule
//      that fails on the marker, a matching rule and a blocking duplicate rule on the key, and a record-triggered flow (after save, create and update) that
//      makes one Task;
//   3. the variant header above, and a `// switch:` line when the plan depends on a setting;
//   4. the `// standard:` header: the names of `standardPlan` (packages/stdlib/src/order-of-execution/plan.ts) at the time you record. A test lists the
//      plans whose probe lacks a phase the standard plan has since gained. Name the case in the plan with `.pinnedBy('<case id>')`.
// What it records: the before and after trigger traces (1), a validation rule failing on the marker (2), the duplicate rule (3), the record-triggered
// flow's Task (every step), the audit fields (1), and the number of DML statements the save used (1-3).
List<String> out = new List<String>();
Id me = UserInfo.getUserId();
Integer s0 = Limits.getDmlStatements();
Sb_Probe__c a = new Sb_Probe__c(Name = 'a', Code__c = 'C-1', Note__c = 'first');
insert a;
out.add('1 insert: statements=' + (Limits.getDmlStatements() - s0));
Sb_Probe__c stored = [SELECT CreatedDate, CreatedById, LastModifiedDate, LastModifiedById, SystemModstamp, OwnerId FROM Sb_Probe__c WHERE Id = :a.Id];
out.add('1 audit: created by me ' + (stored.CreatedById == me) + ', modified by me ' + (stored.LastModifiedById == me) + ', owner me ' + (stored.OwnerId == me)
    + ', created=modified ' + (stored.CreatedDate == stored.LastModifiedDate) + ', modstamp=modified ' + (stored.SystemModstamp == stored.LastModifiedDate));
out.add('1 flow tasks ' + [SELECT COUNT() FROM Task WHERE Subject = 'probe:a:first']);
s0 = Limits.getDmlStatements();
Database.SaveResult marked = Database.insert(new Sb_Probe__c(Name = 'm', Code__c = 'C-2', Marker__c = 'refuse'), false);
out.add('2 marker: success=' + marked.isSuccess() + ' ' + (marked.isSuccess() ? '' : marked.getErrors()[0].getStatusCode() + ' | ' + marked.getErrors()[0].getMessage() + ' | ' + marked.getErrors()[0].getFields()) + ' statements=' + (Limits.getDmlStatements() - s0));
out.add('2 flow tasks ' + [SELECT COUNT() FROM Task WHERE Subject LIKE 'probe:m:%'] + ', rows ' + [SELECT COUNT() FROM Sb_Probe__c WHERE Name = 'm']);
s0 = Limits.getDmlStatements();
Database.SaveResult dupe = Database.insert(new Sb_Probe__c(Name = 'd', Code__c = 'C-1', Note__c = 'dupe'), false);
out.add('3 duplicate: success=' + dupe.isSuccess() + ' ' + (dupe.isSuccess() ? '' : dupe.getErrors()[0].getStatusCode() + ' | ' + dupe.getErrors()[0].getMessage()) + ' statements=' + (Limits.getDmlStatements() - s0));
out.add('3 flow tasks ' + [SELECT COUNT() FROM Task WHERE Subject LIKE 'probe:d:%'] + ', rows ' + [SELECT COUNT() FROM Sb_Probe__c WHERE Name = 'd']);
a.Note__c = 'second';
update a;
out.add('4 update flow tasks ' + [SELECT COUNT() FROM Task WHERE Subject = 'probe:a:second']);
for (String s : out) System.debug(s);
