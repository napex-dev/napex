// In what order a send reports the refusals of several file attachments, alone and beside those of the addresses and the whatId.
Messaging.EmailFileAttachment att(String name, String type, Blob body) {
    Messaging.EmailFileAttachment f = new Messaging.EmailFileAttachment();
    f.setFileName(name);
    f.setContentType(type);
    f.setBody(body);
    return f;
}
void one(String label, Messaging.SingleEmailMessage x) {
    try {
        Messaging.SendEmailResult r = Messaging.sendEmail(new List<Messaging.SingleEmailMessage>{ x }, false)[0];
        String s = label + ' success=' + r.isSuccess();
        for (Messaging.SendEmailError e : r.getErrors()) s += ' | ' + e.getStatusCode() + ': ' + e.getMessage() + ' fields=' + e.getFields();
        System.debug(s);
    } catch (Exception e) { System.debug(label + ' ' + e.getTypeName() + ': ' + e.getMessage()); }
}
Messaging.SingleEmailMessage base() {
    Messaging.SingleEmailMessage x = new Messaging.SingleEmailMessage();
    x.setToAddresses(new List<String>{ 'a@example.invalid' });
    x.setPlainTextBody('body');
    return x;
}
Blob b = Blob.valueOf('hello');
Messaging.SingleEmailMessage x = base();
x.setFileAttachments(new List<Messaging.EmailFileAttachment>{ att('a.txt', 'one', b), null, att('c.txt', null, null) });
one('type, null, no body', x);
Account acc = new Account(Name = 'Mail File Order');
insert acc;
x = base();
x.setWhatId(acc.Id);
x.setFileAttachments(new List<Messaging.EmailFileAttachment>{ att('a.txt', null, null) });
one('bad file on account', x);
System.debug('tasks ' + [SELECT COUNT() FROM Task WHERE WhatId = :acc.Id]);
x = base();
x.setWhatId('001000000000001AAA');
x.setFileAttachments(new List<Messaging.EmailFileAttachment>{ att('a.txt', null, null) });
one('bad file and missing account', x);
x = base();
x.setToAddresses(new List<String>{ 'bad one', 'bad two' });
x.setFileAttachments(new List<Messaging.EmailFileAttachment>{ att('a.txt', null, null) });
one('two bad addresses', x);
x = base();
x.setFileAttachments(new List<Messaging.EmailFileAttachment>{ att('a.txt', null, null) });
List<Messaging.Email> mails = new List<Messaging.Email>{ x };
System.debug('as Email ' + Messaging.sendEmail(mails, false)[0].getErrors()[0].getMessage());
