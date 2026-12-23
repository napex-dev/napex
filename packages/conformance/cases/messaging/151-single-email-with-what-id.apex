// A single email to an address with a whatId (fflib's unit of work relates the mail to a new Opportunity): what the send does and what it leaves behind.
Account a = new Account(Name = 'Mail What');
insert a;
Opportunity o = new Opportunity(Name = 'Mail What Opp', StageName = 'Open', CloseDate = Date.today());
insert o;

String send(Id what, Boolean saveAsActivity) {
    Messaging.SingleEmailMessage m = new Messaging.SingleEmailMessage();
    m.setToAddresses(new List<String>{ 'foobar@example.com' });
    m.setPlainTextBody('See Spot run.');
    m.setSubject('what mail');
    if (what != null) m.setWhatId(what);
    if (saveAsActivity != null) m.setSaveAsActivity(saveAsActivity);
    try {
        List<Messaging.SendEmailResult> r = Messaging.sendEmail(new List<Messaging.SingleEmailMessage>{ m }, false);
        return 'success=' + r[0].isSuccess() + (r[0].isSuccess() ? '' : ' ' + r[0].getErrors()[0].getStatusCode() + ': ' + r[0].getErrors()[0].getMessage() + ' fields=' + r[0].getErrors()[0].getFields().size());
    } catch (Exception e) {
        return e.getTypeName() + ': ' + e.getMessage();
    }
}

System.debug('account default ' + send(a.Id, null));
System.debug('opportunity default ' + send(o.Id, null));
System.debug('missing account ' + send('001000000000001AAA', null));
System.debug('user ' + send(UserInfo.getUserId(), null));
System.debug('invocations ' + Limits.getEmailInvocations());
System.debug('tasks on account ' + [SELECT COUNT() FROM Task WHERE WhatId = :a.Id]);
System.debug('tasks on opportunity ' + [SELECT COUNT() FROM Task WHERE WhatId = :o.Id]);
System.debug('email messages on account ' + [SELECT COUNT() FROM EmailMessage WHERE RelatedToId = :a.Id]);
for (Task t : [SELECT Subject, Status, Priority, TaskSubtype, IsClosed, WhatId, ActivityDate, Description FROM Task WHERE WhatId = :a.Id]) {
    System.debug('task ' + t.Subject + '|' + t.Status + '|' + t.Priority + '|' + t.TaskSubtype + '|' + t.IsClosed + '|' + (t.WhatId == a.Id) + '|due in days ' + Date.today().daysBetween(t.ActivityDate) + '|' + t.Description);
}
for (EmailMessage e : [SELECT Subject, ToAddress, FromAddress, Status, Incoming, TextBody, HtmlBody, RelatedToId, ActivityId FROM EmailMessage WHERE RelatedToId = :a.Id]) {
    System.debug('emailmessage ' + e.Subject + '|' + e.ToAddress + '|' + (e.FromAddress != null) + '|' + e.Status + '|' + e.Incoming + '|' + e.TextBody + '|' + e.HtmlBody + '|' + (e.ActivityId != null));
}
