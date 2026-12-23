// variant: default
// standard: systemValidation, beforeSaveFlows, beforeTriggers, customValidation, duplicateRules, write, afterTriggers, assignmentRules, autoResponseRules, workflowRules, escalationRules, processes, afterSaveFlows, entitlements, parentSave, criteriaBasedSharing, commit, postCommit
// PLAN PROBE for the Task a workflow rule's task action creates: the Task row it makes, its triggers, what it counts as DML, and what an edit does.
Integer d0 = Limits.getDmlStatements();
Integer r0 = Limits.getDmlRows();
Wf_Log.mode = 'task';
Sb_Wf__c r = new Sb_Wf__c(Name = 'todo', Code__c = 'TODO');
insert r;
Wf_Log.mode = '';
System.debug('dml statements ' + (Limits.getDmlStatements() - d0) + ' rows ' + (Limits.getDmlRows() - r0));
List<Task> tasks = [SELECT Subject, Description, Status, Priority, ActivityDate, WhatId, OwnerId, IsReminderSet, IsClosed, TaskSubtype, CreatedById, WhoId FROM Task WHERE WhatId = :r.Id];
System.debug('tasks ' + tasks.size());
for (Task t : tasks) {
  System.debug('subject ' + t.Subject + ' | description ' + t.Description + ' | status ' + t.Status + ' | priority ' + t.Priority);
  System.debug('due in days ' + Date.today().daysBetween(t.ActivityDate));
  System.debug('what is the record ' + (t.WhatId == r.Id) + ' owner is the running user ' + (t.OwnerId == UserInfo.getUserId()) + ' created by the running user ' + (t.CreatedById == UserInfo.getUserId()));
  System.debug('reminder ' + t.IsReminderSet + ' closed ' + t.IsClosed + ' subtype ' + t.TaskSubtype + ' who ' + t.WhoId);
}
r.Note__c = 'edited';
update r;
System.debug('tasks after an edit ' + [SELECT COUNT() FROM Task WHERE WhatId = :r.Id]);
Sb_Wf__c other = new Sb_Wf__c(Name = 'no', Code__c = 'NOTODO');
insert other;
System.debug('tasks for a record the rule does not fire for ' + [SELECT COUNT() FROM Task WHERE WhatId = :other.Id]);
