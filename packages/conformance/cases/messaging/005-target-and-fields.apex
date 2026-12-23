Id uid = '005000000000001AAA';
Messaging.SingleEmailMessage t = new Messaging.SingleEmailMessage();
t.setTargetObjectId(uid);
t.setSubject('target');
t.setPlainTextBody('x');
t.setSaveAsActivity(false);
try {
    List<Messaging.SendEmailResult> rs = Messaging.sendEmail(new List<Messaging.SingleEmailMessage>{ t }, false);
    System.debug('A ' + rs[0].isSuccess() + ' ' + rs[0].getErrors());
} catch (Exception e) { System.debug('A ' + e.getTypeName() + ' ' + e.getMessage()); }
Messaging.SingleEmailMessage s = new Messaging.SingleEmailMessage();
s.setToAddresses(new List<String>{ 'a@example.invalid' });
s.setPlainTextBody('body only');
s.setSaveAsActivity(false);
try {
    List<Messaging.SendEmailResult> rs = Messaging.sendEmail(new List<Messaging.SingleEmailMessage>{ s }, false);
    System.debug('B ' + rs[0].isSuccess() + ' ' + rs[0].getErrors());
} catch (Exception e) { System.debug('B ' + e.getTypeName() + ' ' + e.getMessage()); }
Messaging.SingleEmailMessage h = new Messaging.SingleEmailMessage();
h.setToAddresses(new List<String>{ 'a@example.invalid' });
h.setSubject('html only');
h.setHtmlBody('<p>x</p>');
h.setSaveAsActivity(false);
try {
    List<Messaging.SendEmailResult> rs = Messaging.sendEmail(new List<Messaging.SingleEmailMessage>{ h }, false);
    System.debug('C ' + rs[0].isSuccess() + ' ' + rs[0].getErrors());
} catch (Exception e) { System.debug('C ' + e.getTypeName() + ' ' + e.getMessage()); }
Messaging.SingleEmailMessage w = new Messaging.SingleEmailMessage();
w.setToAddresses(new List<String>{ 'a@example.invalid' });
w.setSubject('what');
w.setPlainTextBody('x');
w.setWhatId(uid);
try {
    List<Messaging.SendEmailResult> rs = Messaging.sendEmail(new List<Messaging.SingleEmailMessage>{ w }, false);
    System.debug('D ' + rs[0].isSuccess() + ' ' + rs[0].getErrors());
} catch (Exception e) { System.debug('D ' + e.getTypeName() + ' ' + e.getMessage()); }
Messaging.SingleEmailMessage o = new Messaging.SingleEmailMessage();
o.setToAddresses(new List<String>{ 'a@example.invalid' });
o.setSubject('owa');
o.setPlainTextBody('x');
o.setSaveAsActivity(false);
o.setOrgWideEmailAddressId(uid);
try {
    List<Messaging.SendEmailResult> rs = Messaging.sendEmail(new List<Messaging.SingleEmailMessage>{ o }, false);
    System.debug('E ' + rs[0].isSuccess() + ' ' + rs[0].getErrors());
} catch (Exception e) { System.debug('E ' + e.getTypeName() + ' ' + e.getMessage()); }
System.debug('F ' + [SELECT COUNT() FROM OrgWideEmailAddress]);
Messaging.SingleEmailMessage tm = new Messaging.SingleEmailMessage();
tm.setToAddresses(new List<String>{ 'a@example.invalid' });
tm.setTemplateId(uid);
tm.setSaveAsActivity(false);
try {
    List<Messaging.SendEmailResult> rs = Messaging.sendEmail(new List<Messaging.SingleEmailMessage>{ tm }, false);
    System.debug('G ' + rs[0].isSuccess() + ' ' + rs[0].getErrors());
} catch (Exception e) { System.debug('G ' + e.getTypeName() + ' ' + e.getMessage()); }
System.debug('H ' + Limits.getEmailInvocations());
