// variant: default
// switch: enhancedEmail=true
// An EmailMessage related to a custom object that has activities (Sb_Parent__c): RelatedToId takes it, and the Task copy of Enhanced Email is related to it. A custom object without activities (Sb_Quiet__c) is refused.
Sb_Parent__c p = new Sb_Parent__c(Name = 'P');
insert p;
EmailMessage m = new EmailMessage(Subject = 'Out', TextBody = 'Body', FromAddress = 'a@example.com', ToAddress = 'b@example.com', RelatedToId = p.Id, Incoming = false);
insert m;
EmailMessage r = [SELECT Status, ActivityId, RelatedToId FROM EmailMessage WHERE Id = :m.Id];
System.debug('related ' + (r.RelatedToId == p.Id));
System.debug('status ' + r.Status);
System.debug('activity ' + (r.ActivityId != null));
for (Task t : [SELECT Id, Subject, Status, TaskSubtype, WhatId, Description FROM Task WHERE WhatId = :p.Id]) {
    System.debug('task ' + t.Subject + ' / ' + t.Status + ' / ' + t.TaskSubtype + ' / what is parent ' + (t.WhatId == p.Id) + ' / is activity ' + (t.Id == r.ActivityId));
    System.debug('description ' + t.Description);
}
System.debug('tasks on parent ' + [SELECT COUNT() FROM Task WHERE WhatId = :p.Id]);
Sb_Quiet__c q = new Sb_Quiet__c();
insert q;
Database.SaveResult bad = Database.insert(new EmailMessage(Subject = 'Bad', FromAddress = 'a@example.com', ToAddress = 'b@example.com', RelatedToId = q.Id), false);
System.debug('without activities ' + bad.isSuccess() + ' ' + (bad.isSuccess() ? '' : bad.getErrors()[0].getStatusCode() + ' | ' + bad.getErrors()[0].getMessage()));
