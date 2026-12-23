// Messages with a targetObjectId that the org refuses. Every message here fails, so none is sent.
Id me = UserInfo.getUserId();
Contact noMail = new Contact(LastName = 'Tgt NoMail');
insert noMail;
Account acc = new Account(Name = 'Tgt Acc');
insert acc;

Messaging.SingleEmailMessage a = new Messaging.SingleEmailMessage();
a.setSubject('a');
a.setTargetObjectId(me);
a.setSaveAsActivity(false);

Messaging.SingleEmailMessage b = new Messaging.SingleEmailMessage();
b.setSubject('b');
b.setPlainTextBody('b');
b.setTargetObjectId(noMail.Id);
b.setSaveAsActivity(false);

Messaging.SingleEmailMessage c = new Messaging.SingleEmailMessage();
c.setSubject('c');
c.setPlainTextBody('c');
c.setTargetObjectId(acc.Id);
c.setSaveAsActivity(false);

Messaging.SingleEmailMessage d = new Messaging.SingleEmailMessage();
d.setSubject('d');
d.setPlainTextBody('d');
d.setTargetObjectId(me);
d.setTreatTargetObjectAsRecipient(false);
d.setSaveAsActivity(false);

Messaging.SingleEmailMessage e = new Messaging.SingleEmailMessage();
e.setSubject('e');
e.setPlainTextBody('e');
e.setTargetObjectId(me);

Messaging.SingleEmailMessage f = new Messaging.SingleEmailMessage();
f.setSubject('f');
f.setPlainTextBody('f');
f.setTargetObjectId(me);
f.setSaveAsActivity(false);
f.setWhatId(acc.Id);

Messaging.SingleEmailMessage g = new Messaging.SingleEmailMessage();
g.setSubject('g');
g.setPlainTextBody('g');
g.setTargetObjectId(noMail.Id);

Map<String, Messaging.SingleEmailMessage> all = new Map<String, Messaging.SingleEmailMessage>{
    'a user without a body' => a, 'b contact without an address' => b, 'c account as target' => c,
    'd user not treated as recipient' => d, 'e user with default save as activity' => e, 'f user with a whatId' => f,
    'g contact with default save as activity' => g
};
for (String k : new List<String>(all.keySet())) {
    try {
        List<Messaging.SendEmailResult> rs = Messaging.sendEmail(new List<Messaging.SingleEmailMessage>{ all.get(k) }, false);
        System.debug(k + ' -> ' + rs[0].isSuccess() + ' ' + rs[0].getErrors());
    } catch (Exception ex) { System.debug(k + ' -> ' + ex.getTypeName() + ': ' + ex.getMessage()); }
}
System.debug('invocations ' + Limits.getEmailInvocations());
delete noMail;
delete acc;
