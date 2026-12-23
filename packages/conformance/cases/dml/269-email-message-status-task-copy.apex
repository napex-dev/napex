// variant: default
// switch: enhancedEmail=true
// The Status of the Task copy of an EmailMessage, for each EmailMessage Status (0 New, 1 Read, 2 Replied, 3 Sent, 4 Forwarded, 5 Draft), and an unset Status.
Account acc = new Account(Name = 'Copy status');
insert acc;
for (String s : new List<String>{ '0', '1', '2', '3', '4', '5' }) {
    EmailMessage m = new EmailMessage(Subject = 'S' + s, TextBody = 'Body', FromAddress = 'a@example.com', ToAddress = 'b@example.com', RelatedToId = acc.Id, Status = s);
    Database.SaveResult r = Database.insert(m, false);
    if (!r.isSuccess()) {
        System.debug('status ' + s + ' refused ' + r.getErrors()[0].getStatusCode() + ' | ' + r.getErrors()[0].getMessage());
        continue;
    }
    EmailMessage back = [SELECT ActivityId FROM EmailMessage WHERE Id = :m.Id];
    Task t = [SELECT Status, Priority, IsClosed, Subject FROM Task WHERE Id = :back.ActivityId];
    System.debug('status ' + s + ' -> task ' + t.Status + ' / ' + t.Priority + ' / closed ' + t.IsClosed + ' / ' + t.Subject);
}
