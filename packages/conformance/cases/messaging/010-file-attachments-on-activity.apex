// A single email with file attachments related to an Account: what its Task and EmailMessage say of the files and which file records it leaves.
Account acc = new Account(Name = 'Mail Files');
insert acc;
Messaging.EmailFileAttachment a = new Messaging.EmailFileAttachment();
a.setFileName('first.txt');
a.setBody(Blob.valueOf('hello'));
a.setContentType('text/plain');
Messaging.EmailFileAttachment b = new Messaging.EmailFileAttachment();
b.setFileName('second.pdf');
b.setBody(Blob.valueOf('pdf'));
b.setInline(true);
Messaging.SingleEmailMessage m = new Messaging.SingleEmailMessage();
m.setToAddresses(new List<String>{ 'a@example.invalid' });
m.setSubject('files mail');
m.setPlainTextBody('body');
m.setWhatId(acc.Id);
m.setFileAttachments(new List<Messaging.EmailFileAttachment>{ a, b });
System.debug('sent ' + Messaging.sendEmail(new List<Messaging.SingleEmailMessage>{ m })[0].isSuccess());
System.debug('id after send ' + a.id + ' ' + b.id);
for (Task t : [SELECT Description FROM Task WHERE WhatId = :acc.Id]) System.debug('task ' + t.Description);
for (EmailMessage e : [SELECT Id, HasAttachment FROM EmailMessage WHERE RelatedToId = :acc.Id]) {
    System.debug('emailmessage hasAttachment=' + e.HasAttachment);
    for (Attachment x : [SELECT Name, ContentType, BodyLength FROM Attachment WHERE ParentId = :e.Id ORDER BY Name]) System.debug('attachment ' + x.Name + '|' + x.ContentType + '|' + x.BodyLength);
    for (ContentDocumentLink l : [SELECT ShareType, Visibility, ContentDocument.Title, ContentDocument.FileExtension, ContentDocument.ContentSize FROM ContentDocumentLink WHERE LinkedEntityId = :e.Id ORDER BY ContentDocument.Title]) System.debug('link ' + l.ContentDocument.Title + '|' + l.ContentDocument.FileExtension + '|' + l.ContentDocument.ContentSize + '|' + l.ShareType + '|' + l.Visibility);
}
System.debug('files on account ' + [SELECT COUNT() FROM ContentDocumentLink WHERE LinkedEntityId = :acc.Id] + ' attachments on account ' + [SELECT COUNT() FROM Attachment WHERE ParentId = :acc.Id]);
