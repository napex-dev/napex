// variant: default
// standard: systemValidation, beforeSaveFlows, beforeTriggers, customValidation, duplicateRules, write, afterTriggers, assignmentRules, autoResponseRules, workflowRules, escalationRules, processes, afterSaveFlows, entitlements, parentSave, criteriaBasedSharing, commit, postCommit
// PLAN PROBE for a Task and an Event insert and update: what the triggers see on each event (the defaults the platform fills are there before the
// before triggers), the audit fields, the DML statements, and what a row refused by a before trigger leaves behind. Triggers: classes/Ord_ActTaskTrg,
// Ord_ActEventTrg print while Ord_Act.enabled.
List<String> out = new List<String>();
Id me = UserInfo.getUserId();
Account acc = new Account(Name = 'Act probe');
insert acc;
Ord_Act.enabled = true;
Integer s0 = Limits.getDmlStatements();
Task t = new Task(Subject = 'T1', WhatId = acc.Id);
insert t;
out.add('1 task insert: statements=' + (Limits.getDmlStatements() - s0) + ', in memory status=' + t.Status + ' priority=' + t.Priority);
s0 = Limits.getDmlStatements();
Event e = new Event(Subject = 'E1', WhatId = acc.Id, StartDateTime = Datetime.newInstanceGmt(2030, 1, 1, 9, 0, 0), EndDateTime = Datetime.newInstanceGmt(2030, 1, 1, 10, 0, 0));
insert e;
out.add('2 event insert: statements=' + (Limits.getDmlStatements() - s0) + ', in memory duration=' + e.DurationInMinutes + ' showAs=' + e.ShowAs);
t.Status = 'Completed';
update t;
e.Subject = 'E2';
update e;
Ord_Act.enabled = false;
Task tb = [SELECT Status, IsClosed, AccountId, OwnerId, CreatedById, LastModifiedById, CreatedDate, LastModifiedDate, SystemModstamp FROM Task WHERE Id = :t.Id];
out.add('3 task: status=' + tb.Status + ' closed=' + tb.IsClosed + ' account=' + (tb.AccountId == acc.Id) + ' owner me ' + (tb.OwnerId == me) + ', created by me ' + (tb.CreatedById == me) + ', modified by me ' + (tb.LastModifiedById == me)
    + ', modstamp=modified ' + (tb.SystemModstamp == tb.LastModifiedDate));
Event eb = [SELECT DurationInMinutes, ShowAs, AccountId, OwnerId, CreatedById, LastModifiedById, CreatedDate, LastModifiedDate FROM Event WHERE Id = :e.Id];
out.add('3 event: duration=' + eb.DurationInMinutes + ' showAs=' + eb.ShowAs + ' account=' + (eb.AccountId == acc.Id) + ' owner me ' + (eb.OwnerId == me) + ', created by me ' + (eb.CreatedById == me) + ', modified by me ' + (eb.LastModifiedById == me));
Integer tasks = [SELECT COUNT() FROM Task WHERE WhatId = :acc.Id];
Integer events = [SELECT COUNT() FROM Event WHERE WhatId = :acc.Id];
Ord_Act.enabled = true;
List<Database.SaveResult> two = Database.insert(new List<Task>{ new Task(Subject = 'T2', WhatId = acc.Id), new Task(Subject = 'Refused', WhatId = acc.Id) }, false);
Database.SaveResult refusedEvent = Database.insert(new Event(Subject = 'Refused', WhatId = acc.Id, StartDateTime = Datetime.newInstanceGmt(2030, 1, 2, 9, 0, 0), EndDateTime = Datetime.newInstanceGmt(2030, 1, 2, 10, 0, 0)), false);
Ord_Act.enabled = false;
out.add('4 two tasks: ' + two[0].isSuccess() + ' ' + two[1].isSuccess() + ' ' + (two[1].isSuccess() ? '' : two[1].getErrors()[0].getStatusCode() + ' | ' + two[1].getErrors()[0].getMessage()) + ', tasks added ' + ([SELECT COUNT() FROM Task WHERE WhatId = :acc.Id] - tasks));
out.add('4 refused event: ' + refusedEvent.isSuccess() + ' ' + (refusedEvent.isSuccess() ? '' : refusedEvent.getErrors()[0].getStatusCode() + ' | ' + refusedEvent.getErrors()[0].getMessage()) + ', events added ' + ([SELECT COUNT() FROM Event WHERE WhatId = :acc.Id] - events));
for (String s : out) System.debug(s);
