// variant: default
// switch: enhancedEmail=true
// standard: systemValidation, beforeSaveFlows, beforeTriggers, customValidation, duplicateRules, write, afterTriggers, assignmentRules, autoResponseRules, workflowRules, escalationRules, processes, afterSaveFlows, entitlements, parentSave, criteriaBasedSharing, commit, postCommit
// PLAN PROBE for the Task an EmailMessage insert copies, with Enhanced Email ON (006 is the same script with it off): the message's Status and ActivityId,
// the Task's fields and audit fields, the triggers of both objects in order, the DML statements, and what a refused message leaves behind.
// Triggers: classes/Ord_EmTrg, Ord_TaskTrg print while Ord_Trace.enabled.
List<String> out = new List<String>();
Id me = UserInfo.getUserId();
Account acc = new Account(Name = 'EE probe');
insert acc;
Integer tasks0 = [SELECT COUNT() FROM Task];
Integer s0 = Limits.getDmlStatements();
Ord_Trace.enabled = true;
EmailMessage m = new EmailMessage(Subject = 'Out', TextBody = 'Body', FromAddress = 'a@example.com', ToAddress = 'b@example.com', RelatedToId = acc.Id, Incoming = false);
insert m;
Ord_Trace.enabled = false;
out.add('1 insert: statements=' + (Limits.getDmlStatements() - s0) + ', in memory status=' + m.Status + ' activity=' + (m.ActivityId != null));
EmailMessage r = [SELECT Status, ActivityId, RelatedToId, Incoming FROM EmailMessage WHERE Id = :m.Id];
out.add('1 read back: status=' + r.Status + ' activity=' + (r.ActivityId != null) + ' related=' + (r.RelatedToId == acc.Id) + ' incoming=' + r.Incoming);
out.add('1 tasks created ' + ([SELECT COUNT() FROM Task] - tasks0));
for (Task t : [SELECT Subject, Status, Priority, TaskSubtype, ActivityDate, Description, IsClosed, WhatId, WhoId, OwnerId, CreatedById, LastModifiedById, CreatedDate, LastModifiedDate, Id FROM Task WHERE WhatId = :acc.Id]) {
    out.add('1 task: subject=' + t.Subject + ' status=' + t.Status + ' priority=' + t.Priority + ' subtype=' + t.TaskSubtype + ' date=' + (t.ActivityDate != null) + ' closed=' + t.IsClosed + ' what=' + (t.WhatId == acc.Id) + ' who=' + (t.WhoId != null));
    out.add('1 task description: ' + t.Description);
    out.add('1 task audit: owner me ' + (t.OwnerId == me) + ', created by me ' + (t.CreatedById == me) + ', modified by me ' + (t.LastModifiedById == me) + ', created=modified ' + (t.CreatedDate == t.LastModifiedDate) + ', is the message activity ' + (t.Id == r.ActivityId));
}
tasks0 = [SELECT COUNT() FROM Task];
Ord_Trace.enabled = true;
List<EmailMessage> two = new List<EmailMessage>{
    new EmailMessage(Subject = 'In', Incoming = true, FromAddress = 'b@example.com', ToAddress = 'a@example.com', RelatedToId = acc.Id),
    new EmailMessage(Subject = 'Sent', Status = '3', FromAddress = 'a@example.com', ToAddress = 'b@example.com', RelatedToId = acc.Id)
};
insert two;
Ord_Trace.enabled = false;
out.add('2 two messages: tasks created ' + ([SELECT COUNT() FROM Task] - tasks0));
for (EmailMessage e : [SELECT Subject, Status, Incoming, ActivityId FROM EmailMessage WHERE Id IN :new List<Id>{ two[0].Id, two[1].Id } ORDER BY Subject]) {
    Task t = e.ActivityId == null ? null : [SELECT Subject, Status, Priority, TaskSubtype FROM Task WHERE Id = :e.ActivityId];
    out.add('2 ' + e.Subject + ': status=' + e.Status + ' incoming=' + e.Incoming + ' task=' + (t == null ? 'none' : t.Subject + '/' + t.Status + '/' + t.Priority + '/' + t.TaskSubtype));
}
tasks0 = [SELECT COUNT() FROM Task];
EmailMessage alone = new EmailMessage(Subject = 'Alone', FromAddress = 'a@example.com', ToAddress = 'b@example.com');
insert alone;
EmailMessage ar = [SELECT Status, ActivityId, RelatedToId FROM EmailMessage WHERE Id = :alone.Id];
out.add('3 no related record: status=' + ar.Status + ' activity=' + (ar.ActivityId != null) + ' related=' + (ar.RelatedToId != null) + ' tasks created ' + ([SELECT COUNT() FROM Task] - tasks0));
tasks0 = [SELECT COUNT() FROM Task];
Integer msgs0 = [SELECT COUNT() FROM EmailMessage];
// Not traced: the org runs the Task triggers of the retry twice, which no plan explains yet (the end state is what is recorded).
List<Database.SaveResult> res = Database.insert(new List<EmailMessage>{
    new EmailMessage(Subject = 'Refused', RelatedToId = acc.Id),
    new EmailMessage(Subject = 'Good', ToAddress = 'b@example.com', RelatedToId = acc.Id)
}, false);
out.add('4 partial insert: ' + res[0].isSuccess() + ' ' + res[1].isSuccess() + ' ' + (res[0].isSuccess() ? '' : res[0].getErrors()[0].getStatusCode() + ' | ' + res[0].getErrors()[0].getMessage()) + ', messages ' + ([SELECT COUNT() FROM EmailMessage] - msgs0) + ', tasks ' + ([SELECT COUNT() FROM Task] - tasks0));
tasks0 = [SELECT COUNT() FROM Task];
List<EmailMessage> five = new List<EmailMessage>{
    new EmailMessage(Subject = 'Copies', TextBody = 'Line 1\nLine 2', FromAddress = 'a@example.com', ToAddress = 'b@example.com;c@example.com', CcAddress = 'd@example.com', BccAddress = 'e@example.com', RelatedToId = acc.Id),
    new EmailMessage(HtmlBody = '<b>Html only</b>', FromAddress = 'a@example.com', ToAddress = 'b@example.com', RelatedToId = acc.Id),
    new EmailMessage(Subject = 'Incoming copy', Incoming = true, TextBody = 'Hi', FromAddress = 'b@example.com', ToAddress = 'a@example.com', RelatedToId = acc.Id)
};
insert five;
out.add('5 tasks created ' + ([SELECT COUNT() FROM Task] - tasks0));
for (EmailMessage e : [SELECT Subject, ActivityId FROM EmailMessage WHERE Id IN :new List<Id>{ five[0].Id, five[1].Id, five[2].Id } ORDER BY Subject]) {
    Task t = [SELECT Subject, Status, Description FROM Task WHERE Id = :e.ActivityId];
    out.add('5 task ' + t.Subject + ' | ' + t.Status + ' | ' + t.Description);
}
for (String s : out) System.debug(s);
