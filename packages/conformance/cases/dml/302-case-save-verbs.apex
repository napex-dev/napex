// variant: default
// standard: systemValidation, beforeSaveFlows, beforeTriggers, customValidation, duplicateRules, write, afterTriggers, assignmentRules, autoResponseRules, workflowRules, escalationRules, processes, afterSaveFlows, entitlements, parentSave, criteriaBasedSharing, commit, postCommit
// PLAN PROBE for the Case verbs: a Case inserted, updated, deleted and undeleted shows nothing the standard plan does not. (The scratch org has no Case.BusinessHoursId.)
List<String> out = new List<String>();
Case c = new Case(Subject = 'verbs', Origin = 'Email', Status = 'New');
insert c;
out.add('inserted ' + (c.Id != null));
c.Subject = 'verbs2';
update c;
out.add('subject ' + [SELECT Subject FROM Case WHERE Id = :c.Id].Subject);
delete c;
out.add('after delete ' + [SELECT COUNT() FROM Case WHERE Id = :c.Id]);
undelete c;
out.add('after undelete ' + [SELECT COUNT() FROM Case WHERE Id = :c.Id]);
for (String s : out) System.debug(s);
delete c;
