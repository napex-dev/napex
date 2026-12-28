// sendEmail of single emails with file attachments: which attachments are refused and with what, and whether the message keeps the list or a copy.
Messaging.EmailFileAttachment att(String name, Blob body) {
    Messaging.EmailFileAttachment a = new Messaging.EmailFileAttachment();
    if (name != null) a.setFileName(name);
    if (body != null) a.setBody(body);
    return a;
}
Messaging.SingleEmailMessage mail(List<Messaging.EmailFileAttachment> files) {
    Messaging.SingleEmailMessage m = new Messaging.SingleEmailMessage();
    m.setToAddresses(new List<String>{ 'a@example.invalid' });
    m.setSubject('files');
    m.setPlainTextBody('body');
    m.setFileAttachments(files);
    return m;
}
void show(String label, List<Messaging.SingleEmailMessage> mails) {
    try {
        for (Messaging.SendEmailResult r : Messaging.sendEmail(mails, false)) {
            String s = label + ' success=' + r.isSuccess();
            for (Messaging.SendEmailError e : r.getErrors()) s += ' | ' + e.getStatusCode() + ': ' + e.getMessage() + ' fields=' + e.getFields() + ' target=' + e.getTargetObjectId();
            System.debug(s);
        }
    } catch (Exception e) { System.debug(label + ' ' + e.getTypeName() + ': ' + e.getMessage()); }
}
Blob b = Blob.valueOf('hello');
show('good', new List<Messaging.SingleEmailMessage>{ mail(new List<Messaging.EmailFileAttachment>{ att('a.txt', b) }) });
Messaging.EmailFileAttachment full = att('b', b);
full.setContentType('no such type');
full.setInline(true);
show('type and inline', new List<Messaging.SingleEmailMessage>{ mail(new List<Messaging.EmailFileAttachment>{ full, att('a.txt', b), att('a.txt', b) }) });
show('empty list', new List<Messaging.SingleEmailMessage>{ mail(new List<Messaging.EmailFileAttachment>()) });
show('null list', new List<Messaging.SingleEmailMessage>{ mail(null) });
System.debug('invocations ' + Limits.getEmailInvocations());

// next transaction
Messaging.EmailFileAttachment att(String name, Blob body) {
    Messaging.EmailFileAttachment a = new Messaging.EmailFileAttachment();
    if (name != null) a.setFileName(name);
    if (body != null) a.setBody(body);
    return a;
}
Messaging.SingleEmailMessage mail(List<Messaging.EmailFileAttachment> files) {
    Messaging.SingleEmailMessage m = new Messaging.SingleEmailMessage();
    m.setToAddresses(new List<String>{ 'a@example.invalid' });
    m.setSubject('files');
    m.setPlainTextBody('body');
    m.setFileAttachments(files);
    return m;
}
void show(String label, List<Messaging.SingleEmailMessage> mails) {
    try {
        for (Messaging.SendEmailResult r : Messaging.sendEmail(mails, false)) {
            String s = label + ' success=' + r.isSuccess();
            for (Messaging.SendEmailError e : r.getErrors()) s += ' | ' + e.getStatusCode() + ': ' + e.getMessage() + ' fields=' + e.getFields() + ' target=' + e.getTargetObjectId();
            System.debug(s);
        }
    } catch (Exception e) { System.debug(label + ' ' + e.getTypeName() + ': ' + e.getMessage()); }
}
Blob b = Blob.valueOf('hello');
show('no name', new List<Messaging.SingleEmailMessage>{ mail(new List<Messaging.EmailFileAttachment>{ att(null, b) }) });
show('empty name', new List<Messaging.SingleEmailMessage>{ mail(new List<Messaging.EmailFileAttachment>{ att('', b) }) });
show('no body', new List<Messaging.SingleEmailMessage>{ mail(new List<Messaging.EmailFileAttachment>{ att('a.txt', null) }) });
show('empty body', new List<Messaging.SingleEmailMessage>{ mail(new List<Messaging.EmailFileAttachment>{ att('a.txt', Blob.valueOf('')) }) });
show('nothing set', new List<Messaging.SingleEmailMessage>{ mail(new List<Messaging.EmailFileAttachment>{ att(null, null) }) });
show('null element', new List<Messaging.SingleEmailMessage>{ mail(new List<Messaging.EmailFileAttachment>{ null }) });
show('second bad', new List<Messaging.SingleEmailMessage>{ mail(new List<Messaging.EmailFileAttachment>{ att('a.txt', b), att('a.txt', null) }) });
System.debug('invocations ' + Limits.getEmailInvocations());

// next transaction
Messaging.EmailFileAttachment att(String name, Blob body) {
    Messaging.EmailFileAttachment a = new Messaging.EmailFileAttachment();
    if (name != null) a.setFileName(name);
    if (body != null) a.setBody(body);
    return a;
}
void show(String label, Messaging.SingleEmailMessage m, Boolean allOrNone) {
    try {
        for (Messaging.SendEmailResult r : Messaging.sendEmail(new List<Messaging.SingleEmailMessage>{ m }, allOrNone)) {
            String s = label + ' success=' + r.isSuccess();
            for (Messaging.SendEmailError e : r.getErrors()) s += ' | ' + e.getStatusCode() + ': ' + e.getMessage() + ' fields=' + e.getFields() + ' target=' + e.getTargetObjectId();
            System.debug(s);
        }
    } catch (Exception e) { System.debug(label + ' ' + e.getTypeName() + ': ' + e.getMessage()); }
}
Messaging.SingleEmailMessage base() {
    Messaging.SingleEmailMessage m = new Messaging.SingleEmailMessage();
    m.setToAddresses(new List<String>{ 'a@example.invalid' });
    m.setPlainTextBody('body');
    return m;
}
Blob b = Blob.valueOf('hello');
Messaging.SingleEmailMessage m = base();
m.setFileAttachments(new List<Messaging.EmailFileAttachment>{ att('a.txt', null) });
show('all or none', m, true);
System.debug('invocations ' + Limits.getEmailInvocations());

Messaging.EmailFileAttachment later = att('a.txt', b);
List<Messaging.EmailFileAttachment> files = new List<Messaging.EmailFileAttachment>{ later };
m = base();
m.setFileAttachments(files);
files.add(att('x.txt', null));
show('list changed after', m, false);
later.setBody(null);
show('attachment changed after', m, false);

m = base();
m.setPlainTextBody(null);
m.setFileAttachments(new List<Messaging.EmailFileAttachment>{ att('a.txt', b) });
show('no text body', m, false);

m = base();
m.setToAddresses(new List<String>{ 'not an address' });
m.setFileAttachments(new List<Messaging.EmailFileAttachment>{ att('a.txt', null) });
show('bad address and bad file', m, false);

m = new Messaging.SingleEmailMessage();
m.setTargetObjectId(UserInfo.getUserId());
m.setSaveAsActivity(false);
m.setPlainTextBody('body');
m.setFileAttachments(new List<Messaging.EmailFileAttachment>{ att('a.txt', b) });
show('target user', m, false);

m = base();
m.setFileAttachments(new List<Messaging.EmailFileAttachment>{ att('big.txt', Blob.valueOf('x'.repeat(3000000))) });
show('three million bytes', m, false);
