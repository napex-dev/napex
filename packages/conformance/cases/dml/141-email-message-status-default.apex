List<String> out = new List<String>();
EmailMessage a = new EmailMessage(Subject = 'a', Incoming = true, ToAddress = 'r@example.com', FromAddress = 's@example.com', TextBody = 't');
EmailMessage b = new EmailMessage(Subject = 'b', Incoming = false, ToAddress = 'r@example.com', FromAddress = 's@example.com');
EmailMessage c = new EmailMessage(Subject = 'c');
EmailMessage d = new EmailMessage(Subject = 'd', Incoming = true);
insert new List<EmailMessage>{ a, b, c, d };
out.add('in memory ' + a.Status);
for (EmailMessage m : [SELECT Subject, Incoming, toLabel(Status) FROM EmailMessage WHERE Id IN :new List<Id>{ a.Id, b.Id, c.Id, d.Id } ORDER BY Subject]) {
    out.add(m.Subject + ' incoming ' + m.Incoming + ' status label ' + m.Status);
}
for (EmailMessage m : [SELECT Subject, Status FROM EmailMessage WHERE Id IN :new List<Id>{ a.Id, b.Id, c.Id, d.Id } ORDER BY Subject]) {
    out.add(m.Subject + ' status ' + m.Status);
}
Schema.DescribeFieldResult f = EmailMessage.Status.getDescribe();
out.add('describe nillable ' + f.isNillable() + ' defaultedOnCreate ' + f.isDefaultedOnCreate() + ' default ' + f.getDefaultValue());
for (String s : out) System.debug(s);
