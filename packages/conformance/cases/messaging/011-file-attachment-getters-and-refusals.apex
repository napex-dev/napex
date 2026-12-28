// The getters of an EmailFileAttachment and of a message's attachments, which content types a send refuses, and how several refusals of one message combine.
Messaging.EmailFileAttachment a = new Messaging.EmailFileAttachment();
System.debug('A ' + a.getBody() + ' ' + a.getFileName() + ' ' + a.getContentType() + ' ' + a.getInline() + ' ' + a.getId());
a.setFileName('a.txt');
a.setContentType('text/plain');
a.setBody(Blob.valueOf('hello'));
a.setInline(true);
System.debug('B ' + a.getBody().toString() + ' ' + a.getFileName() + ' ' + a.getContentType() + ' ' + a.getInline() + ' ' + a.getId());
try { a.setInline(null); System.debug('C ' + a.getInline()); } catch (Exception e) { System.debug('C ' + e.getTypeName() + ': ' + e.getMessage()); }
Messaging.SingleEmailMessage m = new Messaging.SingleEmailMessage();
System.debug('D ' + m.getFileAttachments() + ' / ' + m.fileAttachments);
List<Messaging.EmailFileAttachment> files = new List<Messaging.EmailFileAttachment>{ a };
m.setFileAttachments(files);
files.add(new Messaging.EmailFileAttachment());
System.debug('E ' + m.getFileAttachments().size() + ' ' + (m.getFileAttachments()[0] == a) + ' ' + (m.fileAttachments == null));
m.getFileAttachments().add(new Messaging.EmailFileAttachment());
System.debug('F ' + m.getFileAttachments().size());
m.setFileAttachments(new List<Messaging.EmailFileAttachment>());
System.debug('G ' + m.getFileAttachments());
m.setFileAttachments(null);
System.debug('H ' + m.getFileAttachments());
m.setFileAttachments(new Messaging.EmailFileAttachment[]{ null });
System.debug('I ' + m.getFileAttachments());

Messaging.SingleEmailMessage base() {
    Messaging.SingleEmailMessage x = new Messaging.SingleEmailMessage();
    x.setToAddresses(new List<String>{ 'a@example.invalid' });
    x.setPlainTextBody('body');
    return x;
}
Messaging.EmailFileAttachment att(String name, String type, Blob body) {
    Messaging.EmailFileAttachment f = new Messaging.EmailFileAttachment();
    f.setFileName(name);
    f.setContentType(type);
    f.setBody(body);
    return f;
}
String outcome(Messaging.SendEmailResult r) {
    String s = 'success=' + r.isSuccess();
    for (Messaging.SendEmailError e : r.getErrors()) s += ' | ' + e.getStatusCode() + ': ' + e.getMessage() + ' fields=' + e.getFields();
    return s;
}
Blob b = Blob.valueOf('hello');
List<String> types = new List<String>{ null, '', 'application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'application/vnd.openxmlformats-officedocument.presentationml.presentation', 'application/octet-stream', 'image/png', 'text/csv', 'audio/mpeg', 'video/mp4', 'application/x-sandbar', 'sandbar/pdf', 'pdf', 'text/', '/plain', 'text/plain; charset=utf-8', 'TEXT/PLAIN', 'text/pla in', ' text/plain' };
List<Messaging.SingleEmailMessage> mails = new List<Messaging.SingleEmailMessage>();
for (String t : types) {
    Messaging.SingleEmailMessage x = base();
    x.setToAddresses(new List<String>{ 'not an address' });
    x.setFileAttachments(new List<Messaging.EmailFileAttachment>{ att('a.bin', t, b) });
    mails.add(x);
}
List<Messaging.SendEmailResult> rs = Messaging.sendEmail(mails, false);
for (Integer i = 0; i < rs.size(); i++) System.debug('type [' + types[i] + '] ' + outcome(rs[i]));

void one(String label, Messaging.SingleEmailMessage x) {
    try { System.debug(label + ' ' + outcome(Messaging.sendEmail(new List<Messaging.SingleEmailMessage>{ x }, false)[0])); }
    catch (Exception e) { System.debug(label + ' ' + e.getTypeName() + ': ' + e.getMessage()); }
}
Messaging.SingleEmailMessage x = base();
x.setFileAttachments(new List<Messaging.EmailFileAttachment>{ att('a.txt', null, null), null });
one('no body then null', x);
x = base();
x.setFileAttachments(new List<Messaging.EmailFileAttachment>{ null, att('a.txt', null, null) });
one('null then no body', x);
x = base();
x.setFileAttachments(new List<Messaging.EmailFileAttachment>{ att('a.txt', 'one', b), att('b.txt', 'two', b) });
one('two bad types', x);
x = base();
x.setFileAttachments(new List<Messaging.EmailFileAttachment>{ att('a.txt', 'one', null) });
one('bad type and no body', x);
x = base();
x.setPlainTextBody(null);
x.setFileAttachments(new List<Messaging.EmailFileAttachment>{ att('a.txt', null, null) });
one('no body text and bad file', x);
x = base();
x.setToAddresses(null);
x.setFileAttachments(new List<Messaging.EmailFileAttachment>{ att('a.txt', null, null) });
one('no recipient and bad file', x);
x = base();
x.setToAddresses(null);
x.setCcAddresses(new List<String>{ 'bad cc' });
one('bad cc', x);
x = base();
x.setBccAddresses(new List<String>{ 'bad bcc' });
one('bad bcc', x);
x = base();
x.setToAddresses(new List<String>{ 'bad to' });
try { Messaging.sendEmail(new List<Messaging.SingleEmailMessage>{ x }); }
catch (Exception e) { System.debug('all or none ' + e.getTypeName() + ': ' + e.getMessage()); }

// next transaction
Messaging.SingleEmailMessage x = new Messaging.SingleEmailMessage();
x.setTargetObjectId(UserInfo.getUserId());
x.setSaveAsActivity(false);
x.setPlainTextBody('body');
x.setFileAttachments(new List<Messaging.EmailFileAttachment>{ new Messaging.EmailFileAttachment() });
try {
    Messaging.SendEmailResult r = Messaging.sendEmail(new List<Messaging.SingleEmailMessage>{ x }, false)[0];
    System.debug('target user ' + r.isSuccess() + ' ' + r.getErrors());
} catch (Exception e) { System.debug('target user ' + e.getTypeName() + ': ' + e.getMessage()); }

